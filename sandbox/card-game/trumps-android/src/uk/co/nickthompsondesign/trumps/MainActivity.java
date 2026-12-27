package uk.co.nickthompsondesign.trumps;

import android.app.Activity;
import android.content.Intent;
import android.content.ContentValues;
import android.net.Uri;
import android.os.*;
import android.view.*;
import android.webkit.*;
import android.widget.Toast;
import java.io.*;

/** Shows the game from the copy saved on the phone, and looks for updates in the background. */
public class MainActivity extends Activity {
    static final String SITE = "https://nickthompsondesign.co.uk/card-game/trumps/";
    static Copy copy; private WebView web; private long left, checked;

    @Override protected void onCreate(Bundle state) {
        super.onCreate(state);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        copy = new Copy(getFilesDir(), new Copy.Bundled() { public InputStream open(String p) throws IOException { return getAssets().open(p); } }, SITE);
        web = new WebView(this); web.setBackgroundColor(0xFF0E4129); web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        WebSettings s = web.getSettings(); s.setJavaScriptEnabled(true); s.setDomStorageEnabled(true); s.setTextZoom(100); s.setAllowFileAccess(false); s.setAllowContentAccess(false);
        s.setUserAgentString(s.getUserAgentString() + " TrumpsApp/1");
        web.setWebViewClient(new WebViewClient() {
            @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) { return answer(r.getUrl().toString()); }
            @Override public boolean shouldOverrideUrlLoading(WebView v, String url) {
                if (url.startsWith(SITE)) return false;
                try { startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(url))); } catch (Exception e) { } return true;
            }
        });
        web.addJavascriptInterface(new Bridge(), "TrumpsPhone");
        setContentView(web); web.loadUrl(SITE);
    }

    /** Runs before the game's own code. Tells it that it's installed, and gives full screen and file saving something to talk to. */
    static final String SETUP = "<script>(() => { let full = false; const urls = {}, make = URL.createObjectURL, d = Document.prototype;"
        + "Object.defineProperty(navigator, 'standalone', { value: true });"
        + "if (window.ServiceWorkerContainer) ServiceWorkerContainer.prototype.register = () => Promise.reject(new Error('Not needed in the app'));"
        + "Object.defineProperty(d, 'fullscreenElement', { get: () => full ? document.documentElement : null });"
        + "Element.prototype.requestFullscreen = () => { full = true; TrumpsPhone.full(true); return Promise.resolve(); };"
        + "d.exitFullscreen = () => { full = false; TrumpsPhone.full(false); return Promise.resolve(); };"
        + "URL.createObjectURL = b => { const u = make.call(URL, b); urls[u] = b; return u; };"
        + "const click = HTMLAnchorElement.prototype.click; HTMLAnchorElement.prototype.click = function () { const b = urls[this.href], name = this.download; if (b && name) b.text().then(t => TrumpsPhone.save(name, t)); else click.call(this); };"
        + "})();</script>";

    class Bridge {
        @JavascriptInterface public void full(final boolean on) {
            runOnUiThread(new Runnable() { public void run() { full = on; bars(); } });
        }
        @JavascriptInterface public void save(final String name, String text) {
            boolean ok = false;
            if (name.matches("[a-z]+\\.json") && Build.VERSION.SDK_INT >= 29) try {
                ContentValues v = new ContentValues(); v.put("_display_name", name); v.put("mime_type", "application/json"); v.put("relative_path", "Download/Trumps");
                OutputStream o = getContentResolver().openOutputStream(getContentResolver().insert(Uri.parse("content://media/external/downloads"), v)); o.write(text.getBytes("UTF-8")); o.close(); ok = true;
            } catch (Exception e) { }
            final String say = ok ? name + " saved to Downloads, in the Trumps folder" : "Couldn't save " + name + ". Use the website to publish instead.";
            runOnUiThread(new Runnable() { public void run() { Toast.makeText(MainActivity.this, say, Toast.LENGTH_LONG).show(); } });
        }
    }
    private boolean full;
    private void bars() {
        getWindow().getDecorView().setSystemUiVisibility(full ? View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_STABLE : 0);
    }
    @Override public void onWindowFocusChanged(boolean on) { super.onWindowFocusChanged(on); if (on && full) bars(); }

    /** Everything comes from the saved copy. Anything else, such as analytics, is answered with nothing. */
    private WebResourceResponse answer(String url) {
        String p = url.startsWith(SITE) ? url.substring(SITE.length()).split("[?#]")[0] : null; if ("".equals(p)) p = "index.html";
        if ("index.html".equals(p)) try {
            String page = new String(Copy.read(copy.open(p)), "UTF-8").replaceFirst("<head>", java.util.regex.Matcher.quoteReplacement("<head>" + SETUP));
            return new WebResourceResponse("text/html", "utf-8", new ByteArrayInputStream(page.getBytes("UTF-8")));
        } catch (IOException e) { }
        if (p != null) try { return new WebResourceResponse(type(p), p.matches(".*\\.(html|js|json|svg|webmanifest)") ? "utf-8" : null, copy.open(p)); } catch (IOException e) { }
        WebResourceResponse none = new WebResourceResponse("text/plain", "utf-8", new ByteArrayInputStream(new byte[0])); none.setStatusCodeAndReasonPhrase(404, "Not here"); return none;
    }
    private static String type(String p) { return p.endsWith(".html") ? "text/html" : p.endsWith(".js") ? "application/javascript" : p.endsWith(".woff2") ? "font/woff2" : p.endsWith(".svg") ? "image/svg+xml" : p.endsWith(".png") ? "image/png" : p.endsWith(".json") ? "application/json" : p.endsWith(".webmanifest") ? "application/manifest+json" : "text/plain"; }

    @Override protected void onStart() {
        super.onStart(); long now = SystemClock.elapsedRealtime();
        // Coming back after a break is a safe moment to switch: the game in progress is saved on the phone.
        if (left > 0 && now - left > 5 * 60000 && copy.promote()) { full = false; bars(); web.loadUrl(SITE); }
        if (checked == 0 || now - checked > 60 * 60000) { checked = now; new Thread() { @Override public void run() { if (!copy.update()) checked = SystemClock.elapsedRealtime() - 50 * 60000; } }.start(); }
    }
    @Override protected void onStop() { super.onStop(); left = SystemClock.elapsedRealtime(); }
    @Override protected void onPause() { super.onPause(); web.onPause(); }
    @Override protected void onResume() { super.onResume(); web.onResume(); }
    @Override public void onBackPressed() { if (web.canGoBack()) web.goBack(); else moveTaskToBack(true); }
}
