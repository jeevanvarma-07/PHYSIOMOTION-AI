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

public class MainActivity extends Activity {
    private static final ExecutorService worker=Executors.newSingleThreadExecutor();
    private WebView web;
    private String origin;
    private PermissionRequest camera;
    private byte[] pending;
    private boolean foreground, grantOnResume;
    private boolean connected;
    private Button clinicBar;
    private CoachSpeech speech;
    private void speechFailed(){
        if(foreground && web!=null && web.getUrl()!=null && trusted(Uri.parse(web.getUrl())))
            web.evaluateJavascript("window.dispatchEvent(new Event('pm-voice-error'))",null);
    }
    private TextView status;

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        getWindow().getDecorView().setSystemUiVisibility(0);
        connected=this instanceof ClinicActivity;
        if(connected){
            String site=ClinicOrigin.parse(getIntent().getStringExtra("clinic"));
            if(site==null){finish();return;}
            open(site);
            return;
        }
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
        if(connected) return uri!=null && "https".equals(uri.getScheme()) &&
            origin.equals("https://"+uri.getEncodedAuthority());
        return uri!=null && "http".equals(uri.getScheme()) && "127.0.0.1".equals(uri.getHost()) &&
            origin.equals("http://"+uri.getAuthority());
    }
    private void open(String info){
        int split=info.indexOf('|');
        origin=connected ? info : info.substring(0,split);
        web=new WebView(this);
        android.webkit.CookieManager.getInstance().setAcceptCookie(true);
        WebSettings s=web.getSettings();
        s.setUserAgentString(s.getUserAgentString()+" PhysioMotion/0.11 PMCoach/1");
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setCacheMode(WebSettings.LOAD_NO_CACHE);
        FrameLayout container=new FrameLayout(this);
        container.setBackgroundColor(Color.rgb(16,45,55));
        if(connected){
            LinearLayout layout=new LinearLayout(this);
            layout.setOrientation(LinearLayout.VERTICAL);
            clinicBar=new Button(this);
            clinicBar.setAllCaps(false);
            clinicBar.setTextColor(Color.WHITE);
            clinicBar.setBackgroundColor(Color.rgb(16,45,55));
            clinicBar.setText("Back    "+origin);
            clinicBar.setOnClickListener(v->leaveClinic());
            layout.addView(clinicBar);
            layout.addView(web,new LinearLayout.LayoutParams(-1,0,1));
            container.addView(layout,new FrameLayout.LayoutParams(-1,-1));
            android.webkit.CookieManager.getInstance().setAcceptThirdPartyCookies(web,false);
            s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        }else container.addView(web,new FrameLayout.LayoutParams(-1,-1));
        container.setOnApplyWindowInsetsListener((v,ins)->{
            v.setPadding(ins.getSystemWindowInsetLeft(),ins.getSystemWindowInsetTop(),ins.getSystemWindowInsetRight(),ins.getSystemWindowInsetBottom());
            return ins.consumeSystemWindowInsets();
        });
        web.setWebViewClient(new WebViewClient(){
            @Override public void onReceivedError(WebView view,WebResourceRequest req,WebResourceError err){
                if(connected && req.isForMainFrame() && !isFinishing())
                    new AlertDialog.Builder(MainActivity.this).setTitle("Clinic unavailable")
                        .setMessage("Check the clinic address and connection.")
                        .setPositiveButton("Retry",(d,i)->web.loadUrl(origin+"/"))
                        .setNegativeButton("Local app",(d,i)->finish()).show();
            }
            @Override public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest r){
                Uri uri=r.getUrl();
                if(!trusted(uri)) return true;
                String path=uri.getPath();
                if(path==null || !path.startsWith("/device/")) return false;
                if(!foreground || !r.hasGesture() || !r.isForMainFrame() || v.getUrl()==null ||
                        !trusted(Uri.parse(v.getUrl()))) return true;
                if(path.equals("/device/print-week")){
                    ((PrintManager)getSystemService(PRINT_SERVICE)).print("Weekly progress",
                        web.createPrintDocumentAdapter("Weekly progress"),null);
                }else if(path.matches("/device/reminder/[0-9]{13}")){
                    long start=Long.parseLong(uri.getLastPathSegment());
                    long delta=start-System.currentTimeMillis();
                    if(delta<=0 || delta>8L*86400000){
                        notice("Choose a future reminder time");
                        return true;
                    }
                    Intent event=new Intent(Intent.ACTION_INSERT)
                        .setData(android.provider.CalendarContract.Events.CONTENT_URI)
                        .putExtra(android.provider.CalendarContract.EXTRA_EVENT_BEGIN_TIME,start)
                        .putExtra(android.provider.CalendarContract.EXTRA_EVENT_END_TIME,start+600000L)
                        .putExtra(android.provider.CalendarContract.Events.TITLE,"Check your schedule")
                        .putExtra(android.provider.CalendarContract.Events.ACCESS_LEVEL,
                            android.provider.CalendarContract.Events.ACCESS_PRIVATE);
                    try { startActivity(event); }
                    catch(ActivityNotFoundException | SecurityException ex){notice("No calendar available. Set a reminder manually.");}
                }
                return true;
            }
            @Override public WebResourceResponse shouldInterceptRequest(WebView v,WebResourceRequest r){
                if(trusted(r.getUrl()))return null;
                return new WebResourceResponse("text/plain","UTF-8",new ByteArrayInputStream(new byte[0]));
            }
        });
        web.setWebChromeClient(new WebChromeClient(){
            @Override public boolean onJsPrompt(WebView view,String url,String message,String text,JsPromptResult result){
                if(!"PMCoach/1".equals(message)) return false;
                if(!foreground || url==null || view.getUrl()==null || !trusted(Uri.parse(url)) ||
                    !trusted(Uri.parse(view.getUrl())) || text==null || text.length()>240){
                    result.cancel();
                    return true;
                }
                if(speech==null && !text.isEmpty())
                    speech=new CoachSpeech(MainActivity.this,MainActivity.this::speechFailed);
                if(speech==null || speech.say(text)) result.confirm("ok");
                else result.cancel();
                return true;
            }
            @Override public void onPermissionRequest(PermissionRequest r){
                if(!foreground||!trusted(r.getOrigin())||camera!=null||
                   !java.util.Arrays.asList(r.getResources()).contains(PermissionRequest.RESOURCE_VIDEO_CAPTURE)){
                    r.deny();return;
                }
                camera=r;
                if(!connected){requestVideo(r);return;}
                new AlertDialog.Builder(MainActivity.this)
                    .setTitle("Allow camera for this session?")
                    .setMessage(origin+" is requesting camera access. Continue only if this is your clinic.")
                    .setPositiveButton("Allow",(d,i)->requestVideo(r))
                    .setNegativeButton("Cancel",(d,i)->{if(camera==r)answer(false);})
                    .setOnCancelListener(d->{if(camera==r)answer(false);}).show();
            }
            @Override public void onPermissionRequestCanceled(PermissionRequest r){if(camera==r)camera=null;}
        });
        if(!connected) web.addJavascriptInterface(new Exports(),"PhoneReports");
        web.setDownloadListener((url,ua,disposition,mime,size)->{
            if(!trusted(Uri.parse(url))||!url.startsWith(origin+"/api/report?")) return;
            String cookies=android.webkit.CookieManager.getInstance().getCookie(url);
            worker.execute(()->{
                try{
                    HttpURLConnection c=(HttpURLConnection)new URL(url).openConnection();
                    c.setInstanceFollowRedirects(false);
                    c.setConnectTimeout(15000);
                    c.setReadTimeout(30000);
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
        if(connected){web.loadUrl(origin+"/");return;}
        android.webkit.CookieManager.getInstance().setCookie(origin+"/","pm_device="+info.substring(split+1)+"; Path=/; HttpOnly; SameSite=Strict",
            ok->{if(ok&&!isDestroyed())web.loadUrl(origin+"/");});
    }
    private void requestVideo(PermissionRequest r){
        if(camera!=r)return;
        if(!foreground){answer(false);return;}
        if(checkSelfPermission(Manifest.permission.CAMERA)==PackageManager.PERMISSION_GRANTED) answer(true);
        else requestPermissions(new String[]{Manifest.permission.CAMERA},11);
    }
    private void leaveClinic(){
        new AlertDialog.Builder(this).setTitle("Return to the local app?")
            .setMessage("Save open results and sign out first, especially on a shared phone. Leaving does not sign you out.")
            .setNegativeButton("Stay",null).setPositiveButton("Leave",(d,i)->finish()).show();
    }
    private void chooseClinic(){
        if(connected || isDestroyed() || !foreground)return;
        android.widget.EditText input=new android.widget.EditText(this);
        input.setSingleLine(true);
        input.setInputType(android.text.InputType.TYPE_CLASS_TEXT|android.text.InputType.TYPE_TEXT_VARIATION_URI);
        input.setHint("https://clinic.example.org");
        input.setText(getSharedPreferences("clinic",MODE_PRIVATE).getString("origin","https://"));
        AlertDialog dialog=new AlertDialog.Builder(this).setTitle("Connect to a clinic")
            .setMessage("Enter the HTTPS address given by your therapist. Confirm the address before signing in. Local records stay separate.")
            .setView(input).setNegativeButton("Cancel",null).setPositiveButton("Connect",null).create();
        dialog.show();
        dialog.getButton(AlertDialog.BUTTON_POSITIVE).setOnClickListener(v->{
            String host=ClinicOrigin.parse(input.getText().toString());
            if(host==null){input.setError("Enter only the HTTPS clinic address, without a path.");return;}
            getSharedPreferences("clinic",MODE_PRIVATE).edit().putString("origin",host).apply();
            dialog.dismiss();
            startActivity(new Intent(this,ClinicActivity.class).putExtra("clinic",host));
        });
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
        @JavascriptInterface public void connect(){runOnUiThread(MainActivity.this::chooseClinic);}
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
        android.webkit.CookieManager.getInstance().flush();
        if(web!=null) web.evaluateJavascript(
            "window.dispatchEvent(new Event('physiomotion-background'))",null);
        super.onStop();
    }
    @Override protected void onPause(){foreground=false;if(speech!=null)speech.say("");if(web!=null)web.onPause();super.onPause();}
    @Override public void onBackPressed(){
        if(web!=null && web.canGoBack() && web.getUrl()!=null && web.getUrl().startsWith(origin+"/admin/"))web.goBack();
        else if(connected)leaveClinic();
        else super.onBackPressed();
    }
    @Override protected void onDestroy(){answer(false);if(speech!=null)speech.close();if(web!=null)web.destroy();super.onDestroy();}
}
