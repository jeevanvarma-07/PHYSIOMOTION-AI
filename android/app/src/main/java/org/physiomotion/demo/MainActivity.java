package org.physiomotion.demo;

import android.Manifest;
import android.app.*;
import android.content.*;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.print.*;
import android.view.*;
import android.webkit.*;
import android.widget.*;
import com.chaquo.python.Python;
import com.chaquo.python.android.AndroidPlatform;
import java.io.*;
import java.net.*;
import java.util.concurrent.*;

public final class MainActivity extends Activity {
    private static final ExecutorService worker=Executors.newSingleThreadExecutor();
    private WebView web;
    private String origin;
    private PermissionRequest camera;
    private byte[] pending;
    private boolean foreground, grantOnResume;
    private TextView status;

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        getWindow().getDecorView().setSystemUiVisibility(0);
        status=new TextView(this);
        status.setBackgroundColor(Color.rgb(16,45,55));
        status.setTextColor(Color.WHITE);
        status.setGravity(Gravity.CENTER);
        status.setTextSize(19);
        status.setText("PhysioMotion AI\n\nOpening the local clinic…");
        setContentView(status);
        worker.execute(()->{
            try {
                if(!Python.isStarted())Python.start(new AndroidPlatform(getApplicationContext()));
                File dir=new File(getNoBackupFilesDir(),"runtime-"+getPackageManager().getPackageInfo(getPackageName(),0).lastUpdateTime);
                File ready=new File(dir,"site.ready");
                if(!ready.exists()){
                    copy("site",new File(dir,"site"));
                    ready.createNewFile();
                }
                String info=Python.getInstance().getModule("phone_server").callAttr("start",
                    getNoBackupFilesDir().getPath(),new File(dir,"site").getPath()).toString();
                runOnUiThread(()->{if(!isDestroyed()) open(info);});
            } catch(Exception e){
                android.util.Log.e("PhoneBoot","Startup failed",e);
                runOnUiThread(()->status.setText("Could not open PhysioMotion.\n"+e.getClass().getSimpleName()));
            }
        });
    }
    private void copy(String path,File output)throws IOException{
        String[] names=getAssets().list(path);
        if(names!=null&&names.length>0){
            output.mkdirs();
            for(String n:names)copy(path+"/"+n,new File(output,n));
        }else try(InputStream in=getAssets().open(path); OutputStream out=new FileOutputStream(output)){
            byte[] b=new byte[65536]; int n;
            while((n=in.read(b))!=-1)out.write(b,0,n);
        }
    }
    private boolean trusted(Uri uri){
        return uri!=null && "http".equals(uri.getScheme()) && "127.0.0.1".equals(uri.getHost()) &&
            origin.equals("http://"+uri.getAuthority());
    }
    private void open(String info){
        int split=info.indexOf('|');
        origin=info.substring(0,split);
        web=new WebView(this);
        WebSettings s=web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setCacheMode(WebSettings.LOAD_NO_CACHE);
        FrameLayout container=new FrameLayout(this);
        container.setBackgroundColor(Color.rgb(16,45,55));
        container.addView(web,new FrameLayout.LayoutParams(-1,-1));
        container.setOnApplyWindowInsetsListener((v,ins)->{
            v.setPadding(ins.getSystemWindowInsetLeft(),ins.getSystemWindowInsetTop(),ins.getSystemWindowInsetRight(),ins.getSystemWindowInsetBottom());
            return ins.consumeSystemWindowInsets();
        });
        web.setWebViewClient(new WebViewClient(){
            @Override public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest r){
                return !trusted(r.getUrl());
            }
            @Override public WebResourceResponse shouldInterceptRequest(WebView v,WebResourceRequest r){
                if(trusted(r.getUrl()))return null;
                return new WebResourceResponse("text/plain","UTF-8",new ByteArrayInputStream(new byte[0]));
            }
        });
        web.setWebChromeClient(new WebChromeClient(){
            @Override public void onPermissionRequest(PermissionRequest r){
                if(!foreground||!trusted(r.getOrigin())||camera!=null||
                   !java.util.Arrays.asList(r.getResources()).contains(PermissionRequest.RESOURCE_VIDEO_CAPTURE)){
                    r.deny();return;
                }
                camera=r;
                if(checkSelfPermission(Manifest.permission.CAMERA)==PackageManager.PERMISSION_GRANTED) answer(true);
                else requestPermissions(new String[]{Manifest.permission.CAMERA},11);
            }
            @Override public void onPermissionRequestCanceled(PermissionRequest r){if(camera==r)camera=null;}
        });
        web.addJavascriptInterface(new Exports(),"PhoneReports");
        web.setDownloadListener((url,ua,disposition,mime,size)->{
            if(!trusted(Uri.parse(url))||!url.startsWith(origin+"/api/report?")) return;
            String cookies=android.webkit.CookieManager.getInstance().getCookie(url);
            worker.execute(()->{
                try{
                    HttpURLConnection c=(HttpURLConnection)new URL(url).openConnection();
                    c.setInstanceFollowRedirects(false);
                    c.setRequestProperty("Cookie",cookies);
                    try(InputStream in=c.getInputStream();ByteArrayOutputStream out=new ByteArrayOutputStream()){
                        if(!"application/pdf".equals(c.getContentType()))throw new IOException();
                        byte[] buf=new byte[32768];int n;
                        while((n=in.read(buf))!=-1)out.write(buf,0,n);
                        byte[] data=out.toByteArray();
                        runOnUiThread(()->save(data,"application/pdf","progress.pdf"));
                    }finally{c.disconnect();}
                }catch(Exception e){notice("Report download failed");}
            });
        });
        setContentView(container);
        android.webkit.CookieManager.getInstance().setCookie(origin+"/","pm_device="+info.substring(split+1)+"; Path=/; HttpOnly; SameSite=Strict",
            ok->{if(ok&&!isDestroyed())web.loadUrl(origin+"/");});
    }
    private void answer(boolean ok){
        grantOnResume=false;
        if(camera==null)return;
        if(ok && !foreground){grantOnResume=true;return;}
        if(ok)camera.grant(new String[]{PermissionRequest.RESOURCE_VIDEO_CAPTURE});
        else camera.deny();
        camera=null;
    }
    @Override public void onRequestPermissionsResult(int id,String[] permissions,int[] grant){
        super.onRequestPermissionsResult(id,permissions,grant);
        if(id==11)answer(grant.length>0&&grant[0]==PackageManager.PERMISSION_GRANTED);
    }
    private void notice(String message){runOnUiThread(()->Toast.makeText(this,message,Toast.LENGTH_LONG).show());}
    public final class Exports{
        @JavascriptInterface public void json(String value,boolean trial){
            if(value==null||value.length()>2000000)return;
            runOnUiThread(()->save(value.getBytes(java.nio.charset.StandardCharsets.UTF_8),"application/json",trial?"physiomotion-webcam.json":"physiomotion-benchmark.json"));
        }
        @JavascriptInterface public void print(){
            runOnUiThread(()->{
                if(!foreground||isDestroyed())return;
                ((PrintManager)getSystemService(PRINT_SERVICE)).print("Benchmark",web.createPrintDocumentAdapter("Benchmark"),null);
            });
        }
    }
    private void save(byte[] data,String mime,String file){
        if(!foreground||pending!=null)return;
        pending=data;
        try{startActivityForResult(new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType(mime).putExtra(Intent.EXTRA_TITLE,file),12);}
        catch(ActivityNotFoundException e){pending=null;notice("No document picker available");}
    }
    @Override protected void onActivityResult(int id,int result,Intent intent){
        super.onActivityResult(id,result,intent);
        if(id!=12)return;
        byte[] data=pending;pending=null;
        if(result==RESULT_OK&&data!=null&&intent!=null) worker.execute(()->{
            try(OutputStream out=getContentResolver().openOutputStream(intent.getData())){out.write(data);}
            catch(Exception e){notice("Unable to save file");}
        });
    }
    @Override protected void onResume(){
        super.onResume();
        foreground=true;
        if(web!=null)web.onResume();
        if(grantOnResume) answer(checkSelfPermission(Manifest.permission.CAMERA)==PackageManager.PERMISSION_GRANTED);
    }
    @Override protected void onStop(){
        answer(false);
        if(web!=null) web.evaluateJavascript(
            "window.dispatchEvent(new Event('physiomotion-background'))",null);
        super.onStop();
    }
    @Override protected void onPause(){foreground=false;if(web!=null)web.onPause();super.onPause();}
    @Override public void onBackPressed(){
        if(web!=null && web.canGoBack() && web.getUrl()!=null && web.getUrl().startsWith(origin+"/admin/"))web.goBack();
        else super.onBackPressed();
    }
    @Override protected void onDestroy(){answer(false);if(web!=null)web.destroy();super.onDestroy();}
}
