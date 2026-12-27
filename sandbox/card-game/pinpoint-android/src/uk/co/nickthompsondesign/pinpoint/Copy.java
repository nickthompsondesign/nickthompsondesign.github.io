package uk.co.nickthompsondesign.pinpoint;

import java.io.*;
import java.net.*;
import java.security.MessageDigest;
import java.util.*;

/** Keeps the saved copy of the game up to date with the website. No Android code in here, so it can be tested on its own. */
class Copy {
    interface Bundled { InputStream open(String path) throws IOException; }

    private final File site, next; private final Bundled bundled; private final String base;
    private boolean useSaved;

    Copy(File dir, Bundled bundled, String base) { site = new File(dir, "site"); next = new File(dir, "next"); this.bundled = bundled; this.base = base; promote(); }

    /** Swaps in a finished download, if there is one. app.txt is written last, so it only exists when everything else does. */
    synchronized boolean promote() {
        boolean swapped = false;
        if (new File(next, "app.txt").isFile()) { wipe(site); swapped = next.renameTo(site); }
        long saved = 0; try { saved = version(new FileInputStream(new File(site, "app.txt"))); } catch (Exception e) { }
        long inside = 0; try { inside = version(bundled.open("app.txt")); } catch (Exception e) { }
        useSaved = saved > inside; return swapped && useSaved;
    }

    synchronized InputStream open(String path) throws IOException { return useSaved ? new FileInputStream(new File(site, path)) : bundled.open(path); }

    /** Looks for a newer version and downloads it. Returns true when one is ready to use. */
    boolean update() {
        try {
            byte[] list = get(base + "app.txt?t=" + System.currentTimeMillis()); Map<String, String> want = files(new ByteArrayInputStream(list));
            long newest = version(new ByteArrayInputStream(list));
            if (newest <= version(open("app.txt")) || !want.containsKey("index.html")) return false;
            File done = new File(next, "app.txt"); if (done.isFile() && version(new FileInputStream(done)) >= newest) return true;
            wipe(next); Map<String, String> have = files(open("app.txt"));
            for (Map.Entry<String, String> f : want.entrySet()) {
                String path = f.getKey(), sum = f.getValue(); if (path.contains("..") || path.startsWith("/")) return false;
                byte[] data = sum.equals(have.get(path)) ? read(open(path)) : get(base + path + "?v=" + sum.substring(0, 12));
                if (!sum.equals(sha(data))) { wipe(next); return false; } // half-published or damaged: try again another time
                write(new File(next, path), data);
            }
            write(done, list); return true;
        } catch (Exception e) { return false; }
    }

    static long version(InputStream in) throws IOException { String s = new String(read(in), "UTF-8"); return Long.parseLong(s.substring(0, s.indexOf('\n')).trim()); }
    static Map<String, String> files(InputStream in) throws IOException {
        Map<String, String> m = new LinkedHashMap<String, String>(); String[] lines = new String(read(in), "UTF-8").split("\n");
        for (int i = 1; i < lines.length; i++) { int s = lines[i].indexOf(' '); if (s == 64) m.put(lines[i].substring(65).trim(), lines[i].substring(0, 64)); } return m;
    }
    static byte[] read(InputStream in) throws IOException { try { ByteArrayOutputStream o = new ByteArrayOutputStream(); byte[] b = new byte[16384]; int n; while ((n = in.read(b)) > 0) o.write(b, 0, n); return o.toByteArray(); } finally { in.close(); } }
    static byte[] get(String url) throws IOException {
        HttpURLConnection c = (HttpURLConnection) new URL(url).openConnection(); c.setConnectTimeout(10000); c.setReadTimeout(20000); c.setUseCaches(false);
        try { if (c.getResponseCode() != 200) throw new IOException("status " + c.getResponseCode()); return read(c.getInputStream()); } finally { c.disconnect(); }
    }
    static void write(File f, byte[] data) throws IOException { f.getParentFile().mkdirs(); FileOutputStream o = new FileOutputStream(f); try { o.write(data); o.getFD().sync(); } finally { o.close(); } }
    static String sha(byte[] d) throws Exception { StringBuilder s = new StringBuilder(); for (byte b : MessageDigest.getInstance("SHA-256").digest(d)) s.append(String.format("%02x", b & 255)); return s.toString(); }
    static void wipe(File f) { File[] in = f.listFiles(); if (in != null) for (File x : in) wipe(x); f.delete(); }
}
