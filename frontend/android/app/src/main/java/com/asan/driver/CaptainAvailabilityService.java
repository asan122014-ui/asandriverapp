package com.asan.driver;

import android.app.*;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.location.Location;
import android.os.*;
import androidx.annotation.Nullable;
import androidx.core.app.NotificationCompat;
import com.google.android.gms.location.*;
import com.google.android.gms.tasks.CancellationTokenSource;
import org.json.JSONObject;
import java.net.URL;
import javax.net.ssl.HttpsURLConnection;
import java.nio.charset.StandardCharsets;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

// Separate from active trip tracking. The in-memory lease only permits
// availability heartbeat/stop, not account, trip, or payment access.
public class CaptainAvailabilityService extends Service {
    static volatile boolean running=false;
    private static final String CHANNEL="captain_availability";
    private static final int NOTICE_ID=43128;
    private static final long INTERVAL=300000L;
    private static final String BASE="https://asan-driverapp.onrender.com/api/driver/dispatch-availability/";
    private final Handler handler=new Handler(Looper.getMainLooper());
    private final ExecutorService io=Executors.newSingleThreadExecutor();
    private String lease;
    private CancellationTokenSource cancellation;
    private boolean stopping;
    private final Runnable collect=new Runnable(){
        @Override public void run(){ if(stopping||lease==null)return; requestFix(); handler.postDelayed(this,INTERVAL); }
    };
    @Nullable @Override public IBinder onBind(Intent intent){return null;}
    @Override public int onStartCommand(Intent intent,int flags,int startId){
        if(intent!=null&&"OFF".equals(intent.getAction())){stopSelf();return START_NOT_STICKY;}
        String value=intent==null?null:intent.getStringExtra("lease");
        if(value==null||!value.matches("[0-9a-f]{64}")){stopSelf();return START_NOT_STICKY;}
        lease=value;stopping=false;
        try{
            NotificationManager manager=getSystemService(NotificationManager.class);
            if(Build.VERSION.SDK_INT>=26)manager.createNotificationChannel(new NotificationChannel(CHANNEL,"Captain availability",NotificationManager.IMPORTANCE_LOW));
            int pendingFlags=PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE;
            PendingIntent open=PendingIntent.getActivity(this,0,new Intent(this,MainActivity.class),pendingFlags);
            PendingIntent off=PendingIntent.getService(this,1,new Intent(this,CaptainAvailabilityService.class).setAction("OFF"),pendingFlags);
            Notification notification=new NotificationCompat.Builder(this,CHANNEL)
                .setSmallIcon(R.mipmap.ic_launcher).setContentTitle("Asanrides Captain · On duty")
                .setContentText("Updating your location for nearby ride requests.")
                .setOngoing(true).setOnlyAlertOnce(true).setContentIntent(open)
                .addAction(0,"Go off duty",off).setCategory(NotificationCompat.CATEGORY_SERVICE)
                .setPriority(NotificationCompat.PRIORITY_LOW).build();
            if(Build.VERSION.SDK_INT>=29)startForeground(NOTICE_ID,notification,ServiceInfo.FOREGROUND_SERVICE_TYPE_LOCATION);
            else startForeground(NOTICE_ID,notification);
            running=true;handler.removeCallbacks(collect);handler.postDelayed(collect,INTERVAL);
        }catch(SecurityException|IllegalStateException e){stopSelf();}
        return START_NOT_STICKY;
    }
    private void requestFix(){
        if(cancellation!=null)cancellation.cancel();
        cancellation=new CancellationTokenSource();
        try{
            LocationServices.getFusedLocationProviderClient(this).getCurrentLocation(Priority.PRIORITY_HIGH_ACCURACY,cancellation.getToken())
                .addOnSuccessListener(location->{if(location!=null&&!stopping)sendFix(location);})
                .addOnFailureListener(error->{});
        }catch(SecurityException e){stopSelf();}
    }
    private void sendFix(Location fix){
        final String current=lease;
        if(current==null||fix.getAccuracy()>500||fix.getAccuracy()<0||System.currentTimeMillis()-fix.getTime()>120000)return;
        io.execute(()->{
            try{
                JSONObject p=new JSONObject();p.put("latitude",fix.getLatitude());p.put("longitude",fix.getLongitude());p.put("accuracy",fix.getAccuracy());p.put("timestamp",fix.getTime());
                JSONObject body=new JSONObject().put("position",p);
                int status=post("heartbeat",current,body);
                if(status==401||status==403||status==409)handler.post(()->{if(current.equals(lease))stopSelf();});
            }catch(Exception ignored){ /* Server freshness expiry excludes unavailable devices. */ }
        });
    }
    private int post(String path,String token,JSONObject body)throws Exception {
        HttpsURLConnection c=(HttpsURLConnection)new URL(BASE+path).openConnection();
        try{
            c.setConnectTimeout(12000);c.setReadTimeout(12000);c.setInstanceFollowRedirects(false);
            c.setRequestMethod("POST");c.setDoOutput(true);c.setRequestProperty("Authorization","Bearer "+token);c.setRequestProperty("Content-Type","application/json");
            byte[] bytes=body.toString().getBytes(StandardCharsets.UTF_8);c.setFixedLengthStreamingMode(bytes.length);
            try(java.io.OutputStream out=c.getOutputStream()){out.write(bytes);}
            return c.getResponseCode();
        }finally{c.disconnect();}
    }
    @Override public void onDestroy(){
        stopping=true;running=false;handler.removeCallbacks(collect);
        if(cancellation!=null)cancellation.cancel();
        final String old=lease;lease=null;
        if(old!=null)io.execute(()->{try{post("stop",old,new JSONObject());}catch(Exception ignored){}});
        io.shutdown();stopForeground(STOP_FOREGROUND_REMOVE);super.onDestroy();
    }
}