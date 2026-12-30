package vn.cleanbox.app;

import android.Manifest;
import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.ClipData;
import android.content.ContentResolver;
import android.content.ContentValues;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.content.res.Configuration;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.provider.MediaStore;
import android.util.Base64;
import android.view.View;
import android.view.Window;
import android.webkit.DownloadListener;
import android.webkit.JavascriptInterface;
import android.webkit.MimeTypeMap;
import android.webkit.URLUtil;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.Toast;

import androidx.activity.OnBackPressedCallback;
import androidx.activity.result.ActivityResultLauncher;
import androidx.activity.result.contract.ActivityResultContracts;
import androidx.annotation.NonNull;
import androidx.annotation.Nullable;
import androidx.appcompat.app.AppCompatActivity;
import androidx.core.content.ContextCompat;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import androidx.webkit.WebViewAssetLoader;

import java.io.ByteArrayInputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.OutputStream;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

/**
 * CleanBox native Android WebView wrapper.
 * - Phục vụ tài nguyên cục bộ qua WebViewAssetLoader (https://appassets.androidplatform.net)
 *   giúp Web Crypto API (SHA-256/512), Service Worker, Clipboard hoạt động đầy đủ khi offline 100%.
 * - Hỗ trợ chọn nhiều tệp (<input type="file">), tải tệp blob:/data: vào thư mục Downloads.
 * - Đồng bộ màu thanh trạng thái / điều hướng theo Light/Dark mode và safe-area Android 15.
 */
public class MainActivity extends AppCompatActivity {

    private static final String APP_HOST = "appassets.androidplatform.net";
    private static final String START_URL = "https://" + APP_HOST + "/assets/www/index.html";

    private WebView webView;
    private FrameLayout rootView;
    private WebViewAssetLoader assetLoader;
    private ValueCallback<Uri[]> filePathCallback;
    private long lastBackPressMs = 0L;

    private PendingDownload pendingDownload;

    private static final class PendingDownload {
        final byte[] bytes;
        final String filename;
        final String mimeType;

        PendingDownload(byte[] bytes, String filename, String mimeType) {
            this.bytes = bytes;
            this.filename = filename;
            this.mimeType = mimeType;
        }
    }

    private final ActivityResultLauncher<Intent> filePickerLauncher =
            registerForActivityResult(new ActivityResultContracts.StartActivityForResult(), result -> {
                if (filePathCallback == null) return;
                Uri[] results = null;
                if (result.getResultCode() == Activity.RESULT_OK && result.getData() != null) {
                    Intent data = result.getData();
                    ClipData clip = data.getClipData();
                    if (clip != null && clip.getItemCount() > 0) {
                        List<Uri> uris = new ArrayList<>();
                        for (int i = 0; i < clip.getItemCount(); i++) {
                            Uri u = clip.getItemAt(i).getUri();
                            if (u != null) uris.add(u);
                        }
                        results = uris.toArray(new Uri[0]);
                    } else if (data.getData() != null) {
                        results = new Uri[]{data.getData()};
                    }
                }
                filePathCallback.onReceiveValue(results);
                filePathCallback = null;
            });

    private final ActivityResultLauncher<String> storagePermLauncher =
            registerForActivityResult(new ActivityResultContracts.RequestPermission(), granted -> {
                if (pendingDownload != null) {
                    saveBytesInternal(pendingDownload.bytes, pendingDownload.filename, pendingDownload.mimeType, granted);
                    pendingDownload = null;
                }
            });

    @SuppressLint({"SetJavaScriptEnabled", "JavascriptInterface"})
    @Override
    protected void onCreate(@Nullable Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        WindowCompat.setDecorFitsSystemWindows(getWindow(), false);

        rootView = new FrameLayout(this);
        rootView.setBackgroundColor(isSystemDark() ? Color.parseColor("#070E1C") : Color.parseColor("#EEF4FC"));

        webView = new WebView(this);
        webView.setBackgroundColor(Color.TRANSPARENT);
        webView.setOverScrollMode(View.OVER_SCROLL_NEVER);
        webView.setVerticalScrollBarEnabled(false);
        webView.setHorizontalScrollBarEnabled(false);

        rootView.addView(webView, new FrameLayout.LayoutParams(
                FrameLayout.LayoutParams.MATCH_PARENT,
                FrameLayout.LayoutParams.MATCH_PARENT
        ));
        setContentView(rootView);

        // Safe-area cho tai thỏ / Dynamic Island / thanh cử chỉ / bàn phím (Android 5 -> 15+)
        ViewCompat.setOnApplyWindowInsetsListener(rootView, (v, insets) -> {
            Insets sys = insets.getInsets(
                    WindowInsetsCompat.Type.systemBars()
                            | WindowInsetsCompat.Type.displayCutout()
                            | WindowInsetsCompat.Type.ime()
            );
            v.setPadding(sys.left, sys.top, sys.right, sys.bottom);
            return WindowInsetsCompat.CONSUMED;
        });

        applySystemBars(isSystemDark() ? "#070E1C" : "#EEF4FC", isSystemDark());

        assetLoader = new WebViewAssetLoader.Builder()
                .setDomain(APP_HOST)
                .addPathHandler("/assets/", new WebViewAssetLoader.AssetsPathHandler(this))
                .build();

        configureWebSettings(webView.getSettings());
        webView.addJavascriptInterface(new AndroidBridge(), "CleanBoxAndroid");

        webView.setWebViewClient(new WebViewClient() {
            @Nullable
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                Uri url = request.getUrl();
                if (APP_HOST.equals(url.getHost())) {
                    return assetLoader.shouldInterceptRequest(url);
                }
                if (!BuildConfig.ALLOW_ONLINE_CDN) {
                    String scheme = url.getScheme();
                    if ("http".equalsIgnoreCase(scheme) || "https".equalsIgnoreCase(scheme)) {
                        return new WebResourceResponse(
                                "text/plain",
                                "UTF-8",
                                204,
                                "Offline Blocked",
                                Collections.emptyMap(),
                                new ByteArrayInputStream(new byte[0])
                        );
                    }
                }
                return super.shouldInterceptRequest(view, request);
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri url = request.getUrl();
                String host = url.getHost();
                if (APP_HOST.equals(host)) return false;
                String scheme = url.getScheme();
                if ("http".equalsIgnoreCase(scheme) || "https".equalsIgnoreCase(scheme) || "mailto".equalsIgnoreCase(scheme)) {
                    openExternalUrl(url);
                    return true;
                }
                return true;
            }

            @Override
            public void onPageFinished(WebView view, String url) {
                super.onPageFinished(view, url);
                injectNativeBridgeHelpers();
            }
        });

        webView.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(WebView view,
                                             ValueCallback<Uri[]> callback,
                                             FileChooserParams params) {
                if (filePathCallback != null) {
                    filePathCallback.onReceiveValue(null);
                }
                filePathCallback = callback;
                try {
                    Intent intent = new Intent(Intent.ACTION_GET_CONTENT);
                    intent.addCategory(Intent.CATEGORY_OPENABLE);
                    String[] accepts = params.getAcceptTypes();
                    if (accepts != null && accepts.length == 1 && accepts[0] != null && !accepts[0].trim().isEmpty()) {
                        String t = accepts[0].trim();
                        intent.setType(t.contains("/") ? t : "*/*");
                    } else {
                        intent.setType("*/*");
                    }
                    if (params.getMode() == FileChooserParams.MODE_OPEN_MULTIPLE) {
                        intent.putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true);
                    }
                    filePickerLauncher.launch(Intent.createChooser(intent, "Chọn tệp"));
                    return true;
                } catch (Exception e) {
                    filePathCallback = null;
                    Toast.makeText(MainActivity.this, "Không mở được trình chọn tệp", Toast.LENGTH_SHORT).show();
                    return false;
                }
            }
        });

        webView.setDownloadListener(new DownloadListener() {
            @Override
            public void onDownloadStart(String url, String userAgent, String contentDisposition,
                                        String mimetype, long contentLength) {
                if (url != null && url.startsWith("data:")) {
                    String fname = URLUtil.guessFileName(url, contentDisposition, mimetype);
                    handleDataUrlSave(url, fname, mimetype);
                } else if (url != null && (url.startsWith("http://") || url.startsWith("https://"))) {
                    openExternalUrl(Uri.parse(url));
                }
            }
        });

        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                webView.evaluateJavascript(
                        "(function(){" +
                                "var m=document.querySelector('.modal-backdrop:not(.hidden)');" +
                                "if(m){m.classList.add('hidden');return 'handled';}" +
                                "var d=document.getElementById('mobile-drawer');" +
                                "if(d&&!d.classList.contains('hidden')){d.classList.add('hidden');return 'handled';}" +
                                "if(window.CB&&CB.state&&CB.state.currentTool!=='home'){CB.switchTool('home');return 'handled';}" +
                                "return 'exit';" +
                                "})()",
                        result -> {
                            if (result != null && result.contains("handled")) return;
                            long now = System.currentTimeMillis();
                            if (now - lastBackPressMs < 2000) {
                                finish();
                            } else {
                                lastBackPressMs = now;
                                Toast.makeText(MainActivity.this, "Bấm Back lần nữa để thoát CleanBox", Toast.LENGTH_SHORT).show();
                            }
                        }
                );
            }
        });

        if (savedInstanceState != null) {
            webView.restoreState(savedInstanceState);
        } else {
            webView.loadUrl(START_URL);
        }
    }

    private void configureWebSettings(@NonNull WebSettings s) {
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setCacheMode(BuildConfig.ALLOW_ONLINE_CDN ? WebSettings.LOAD_DEFAULT : WebSettings.LOAD_NO_CACHE);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(true);
        s.setAllowFileAccessFromFileURLs(false);
        s.setAllowUniversalAccessFromFileURLs(false);
        s.setSupportZoom(false);
        s.setBuiltInZoomControls(false);
        s.setDisplayZoomControls(false);
        s.setUseWideViewPort(true);
        s.setLoadWithOverviewMode(true);
        s.setMediaPlaybackRequiresUserGesture(true);
        s.setTextZoom(100);
    }

    private void injectNativeBridgeHelpers() {
        String js = "(function(){" +
                "if(window.__cbBridgeReady)return;window.__cbBridgeReady=true;" +
                "document.addEventListener('click',function(e){" +
                "  var a=e.target&&e.target.closest?e.target.closest('a[download]'):null;" +
                "  if(!a)return;" +
                "  var href=a.getAttribute('href')||'';" +
                "  var fname=a.getAttribute('download')||'cleanbox-file';" +
                "  if(href.indexOf('blob:')===0||href.indexOf('data:')===0){" +
                "    e.preventDefault();e.stopPropagation();" +
                "    if(href.indexOf('data:')===0){" +
                "      window.CleanBoxAndroid.saveBase64(href,fname,'');" +
                "    }else{" +
                "      fetch(href).then(function(r){return r.blob();}).then(function(b){" +
                "        var fr=new FileReader();" +
                "        fr.onloadend=function(){window.CleanBoxAndroid.saveBase64(fr.result,fname,b.type||'');};" +
                "        fr.readAsDataURL(b);" +
                "      }).catch(function(){});" +
                "    }" +
                "  }" +
                "},true);" +
                "function syncBar(){" +
                "  var isDark=document.documentElement.classList.contains('dark');" +
                "  var m=document.querySelector('meta[name=\"theme-color\"]');" +
                "  var c=(m&&m.content)||(isDark?'#070E1C':'#EEF4FC');" +
                "  try{window.CleanBoxAndroid.setSystemBars(c,isDark);}catch(e){}" +
                "}" +
                "syncBar();" +
                "try{" +
                "  new MutationObserver(syncBar).observe(document.documentElement,{attributes:true,attributeFilter:['class']});" +
                "  var tm=document.querySelector('meta[name=\"theme-color\"]');" +
                "  if(tm)new MutationObserver(syncBar).observe(tm,{attributes:true,attributeFilter:['content']});" +
                "}catch(e){}" +
                "})();";
        webView.evaluateJavascript(js, null);
    }

    private boolean isSystemDark() {
        int mask = getResources().getConfiguration().uiMode & Configuration.UI_MODE_NIGHT_MASK;
        return mask == Configuration.UI_MODE_NIGHT_YES;
    }

    private void applySystemBars(String hexColor, boolean isDark) {
        try {
            int color = Color.parseColor(hexColor);
            Window window = getWindow();
            rootView.setBackgroundColor(color);
            if (Build.VERSION.SDK_INT < Build.VERSION_CODES.VANILLA_ICE_CREAM) {
                window.setStatusBarColor(color);
                window.setNavigationBarColor(color);
            }
            WindowInsetsControllerCompat ctrl = WindowCompat.getInsetsController(window, window.getDecorView());
            ctrl.setAppearanceLightStatusBars(!isDark);
            ctrl.setAppearanceLightNavigationBars(!isDark);
        } catch (IllegalArgumentException ignored) {
        }
    }

    private void openExternalUrl(Uri uri) {
        try {
            Intent intent = new Intent(Intent.ACTION_VIEW, uri);
            startActivity(intent);
        } catch (Exception e) {
            Toast.makeText(this, "Không thể mở liên kết ngoài", Toast.LENGTH_SHORT).show();
        }
    }

    private void handleDataUrlSave(String dataUrl, String rawFilename, String fallbackMime) {
        try {
            int comma = dataUrl.indexOf(',');
            if (comma < 0) return;
            String header = dataUrl.substring(0, comma);
            String base64 = dataUrl.substring(comma + 1);
            String mime = fallbackMime;
            if (mime == null || mime.isEmpty()) {
                int semi = header.indexOf(';');
                if (header.startsWith("data:") && semi > 5) {
                    mime = header.substring(5, semi);
                }
            }
            if (mime == null || mime.isEmpty()) mime = "application/octet-stream";

            byte[] bytes = Base64.decode(base64, Base64.DEFAULT);
            String safeName = sanitizeFilename(rawFilename, mime);

            if (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q) {
                boolean hasPerm = ContextCompat.checkSelfPermission(this, Manifest.permission.WRITE_EXTERNAL_STORAGE)
                        == PackageManager.PERMISSION_GRANTED;
                if (!hasPerm) {
                    pendingDownload = new PendingDownload(bytes, safeName, mime);
                    storagePermLauncher.launch(Manifest.permission.WRITE_EXTERNAL_STORAGE);
                    return;
                }
            }
            saveBytesInternal(bytes, safeName, mime, true);
        } catch (Exception e) {
            runOnUiThread(() -> Toast.makeText(this, "Lỗi lưu tệp: " + e.getMessage(), Toast.LENGTH_LONG).show());
        }
    }

    private void saveBytesInternal(byte[] bytes, String filename, String mimeType, boolean allowPublic) {
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                ContentResolver cr = getContentResolver();
                ContentValues cv = new ContentValues();
                cv.put(MediaStore.Downloads.DISPLAY_NAME, filename);
                cv.put(MediaStore.Downloads.MIME_TYPE, mimeType);
                cv.put(MediaStore.Downloads.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS + "/CleanBox");
                cv.put(MediaStore.Downloads.IS_PENDING, 1);
                Uri uri = cr.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, cv);
                if (uri == null) throw new IllegalStateException("Không tạo được tệp trong Downloads");
                try (OutputStream out = cr.openOutputStream(uri)) {
                    if (out == null) throw new IllegalStateException("Không mở được luồng ghi");
                    out.write(bytes);
                }
                cv.clear();
                cv.put(MediaStore.Downloads.IS_PENDING, 0);
                cr.update(uri, cv, null, null);
                runOnUiThread(() -> Toast.makeText(this, "Đã lưu: Downloads/CleanBox/" + filename, Toast.LENGTH_LONG).show());
            } else {
                File dir = allowPublic
                        ? new File(Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOWNLOADS), "CleanBox")
                        : getExternalFilesDir(Environment.DIRECTORY_DOWNLOADS);
                if (dir != null && !dir.exists()) dir.mkdirs();
                File outFile = new File(dir, filename);
                try (FileOutputStream fos = new FileOutputStream(outFile)) {
                    fos.write(bytes);
                }
                runOnUiThread(() -> Toast.makeText(this, "Đã lưu: " + outFile.getName(), Toast.LENGTH_LONG).show());
            }
        } catch (Exception e) {
            runOnUiThread(() -> Toast.makeText(this, "Không lưu được tệp: " + e.getMessage(), Toast.LENGTH_LONG).show());
        }
    }

    private String sanitizeFilename(String raw, String mime) {
        String name = (raw == null ? "" : raw)
                .replaceAll("[\\\\/:*?\"<>|\\x00-\\x1f]", "-")
                .replaceAll("\\.{2,}", ".")
                .trim();
        if (name.isEmpty()) {
            String ext = MimeTypeMap.getSingleton().getExtensionFromMimeType(mime);
            name = "cleanbox-" + System.currentTimeMillis() + (ext != null ? "." + ext : "");
        }
        return name;
    }

    public final class AndroidBridge {
        @JavascriptInterface
        public void saveBase64(String dataUrl, String filename, String mimeType) {
            handleDataUrlSave(dataUrl, filename, mimeType);
        }

        @JavascriptInterface
        public void setSystemBars(String hexColor, boolean isDark) {
            runOnUiThread(() -> applySystemBars(hexColor, isDark));
        }
    }

    @Override
    protected void onSaveInstanceState(@NonNull Bundle outState) {
        super.onSaveInstanceState(outState);
        webView.saveState(outState);
    }

    @Override
    protected void onDestroy() {
        if (webView != null) {
            webView.destroy();
        }
        super.onDestroy();
    }
}
