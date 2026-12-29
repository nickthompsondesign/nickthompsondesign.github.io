package uk.co.nickthompsondesign.pinpoint;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.os.*;
import android.view.*;
import android.webkit.*;
import java.io.*;

/** Shows the game from the copy saved on the phone, and looks for updates in the background. */
public class MainActivity extends Activity {
    static final String SITE = "https://nickthompsondesign.co.uk/card-game/pinpoint/";
    static Copy copy; private WebView web; private long left, checked;

    @Override protected void onCreate(Bundle state) {
        super.onCreate(state);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        copy = new Copy(getFilesDir(), new Copy.Bundled() { public InputStream open(String p) throws IOException { return getAssets().open(p); } }, SITE);
        web = new WebView(this); web.setBackgroundColor(0xFFC2410C); web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        WebSettings s = web.getSettings(); s.setJavaScriptEnabled(true); s.setDomStorageEnabled(true); s.setTextZoom(100); s.setAllowFileAccess(false); s.setAllowContentAccess(false);
        s.setUserAgentString(s.getUserAgentString() + " PinpointApp/1");
        web.setWebViewClient(new WebViewClient() {
            @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) { return answer(r.getUrl().toString()); }
            @Override public boolean shouldOverrideUrlLoading(WebView v, String url) {
                if (url.startsWith(SITE)) return false;
                try { startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(url))); } catch (Exception e) { } return true;
            }
        });
        setContentView(web); web.loadUrl(SITE);
    }

    /** Everything comes from the saved copy. The answer lookup goes to the internet. Anything else, such as analytics, is answered with nothing. */
    private WebResourceResponse answer(String url) {
        if (url.matches("https://[a-z0-9.-]+\\.workers\\.dev(/.*)?")) return null; // the answer lookup is the one thing allowed out to the internet
        String p = url.startsWith(SITE) ? url.substring(SITE.length()).split("[?#]")[0] : null; if ("".equals(p)) p = "index.html";
        if (p != null) try { return new WebResourceResponse(type(p), p.matches(".*\\.(html|js|svg|webmanifest)") ? "utf-8" : null, copy.open(p)); } catch (IOException e) { }
        WebResourceResponse none = new WebResourceResponse("text/plain", "utf-8", new ByteArrayInputStream(new byte[0])); none.setStatusCodeAndReasonPhrase(404, "Not here"); return none;
    }
    private static String type(String p) { return p.endsWith(".html") ? "text/html" : p.endsWith(".js") ? "application/javascript" : p.endsWith(".woff2") ? "font/woff2" : p.endsWith(".svg") ? "image/svg+xml" : p.endsWith(".png") ? "image/png" : p.endsWith(".webmanifest") ? "application/manifest+json" : "text/plain"; }

    @Override protected void onStart() {
        super.onStart(); long now = SystemClock.elapsedRealtime();
        // Coming back after a break is a safe moment to switch: the game in progress is saved on the phone.
        if (left > 0 && now - left > 5 * 60000 && copy.promote()) web.loadUrl(SITE);
        if (checked == 0 || now - checked > 60 * 60000) { checked = now; new Thread() { @Override public void run() { if (!copy.update()) checked = SystemClock.elapsedRealtime() - 50 * 60000; } }.start(); }
    }
    @Override protected void onStop() { super.onStop(); left = SystemClock.elapsedRealtime(); }
    @Override protected void onPause() { super.onPause(); web.onPause(); }
    @Override protected void onResume() { super.onResume(); web.onResume(); }
    @Override public void onBackPressed() { if (web.canGoBack()) web.goBack(); else moveTaskToBack(true); }
}
