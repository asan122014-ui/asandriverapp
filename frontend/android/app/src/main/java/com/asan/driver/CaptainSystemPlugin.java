package com.asan.driver;

import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.content.Context;
import android.content.Intent;
import android.location.LocationManager;
import android.net.ConnectivityManager;
import android.net.NetworkCapabilities;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import android.os.Handler;
import android.os.Looper;
import android.provider.Settings;
import androidx.core.content.pm.PackageInfoCompat;
import androidx.core.app.NotificationManagerCompat;
import androidx.core.location.LocationManagerCompat;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.google.android.play.core.appupdate.AppUpdateManagerFactory;
import com.google.android.play.core.install.model.UpdateAvailability;
import java.util.concurrent.atomic.AtomicBoolean;

/** Read-only Play update eligibility and user-initiated system settings links. */
@CapacitorPlugin(name = "CaptainSystem")
public final class CaptainSystemPlugin extends Plugin {
    private static final String PLAY = "com.android.vending";
    private boolean installedByPlay() throws PackageManager.NameNotFoundException {
        PackageManager pm = getContext().getPackageManager();
        String pack = getContext().getPackageName();
        @SuppressWarnings("deprecation")
        String installer = Build.VERSION.SDK_INT >= Build.VERSION_CODES.R ?
            pm.getInstallSourceInfo(pack).getInstallingPackageName() : pm.getInstallerPackageName(pack);
        return PLAY.equals(installer);
    }
    private void resolveStatus(PluginCall call, AtomicBoolean done, boolean byPlay, boolean available, long current, long next) {
        if (!done.compareAndSet(false,true)) return;
        JSObject obj = new JSObject();
        obj.put("installedByPlay",byPlay);
        obj.put("available",available);
        obj.put("currentVersion",current);
        obj.put("availableVersion",next);
        obj.put("trackingActive",LocationService.isTrackingActive());
        call.resolve(obj);
    }
    @PluginMethod
    public void trackingStatus(PluginCall call) {
        JSObject obj = new JSObject();
        obj.put("trackingActive",LocationService.isTrackingActive());
        call.resolve(obj);
    }
    @PluginMethod
    public void checkStatus(PluginCall call) {
        final AtomicBoolean done = new AtomicBoolean(false);
        try {
            PackageInfo currentInfo = getContext().getPackageManager().getPackageInfo(getContext().getPackageName(),0);
            long current = PackageInfoCompat.getLongVersionCode(currentInfo);
            if (!installedByPlay()) { resolveStatus(call,done,false,false,current,0); return; }
            Handler handler = new Handler(Looper.getMainLooper());
            Runnable timeout=()->resolveStatus(call,done,true,false,current,0);
            handler.postDelayed(timeout,6000);
            AppUpdateManagerFactory.create(getContext()).getAppUpdateInfo()
                .addOnSuccessListener(info -> {
                    handler.removeCallbacks(timeout);
                    int state = info.updateAvailability();
                    boolean available = state==UpdateAvailability.UPDATE_AVAILABLE ||
                        state==UpdateAvailability.DEVELOPER_TRIGGERED_UPDATE_IN_PROGRESS;
                    resolveStatus(call,done,true,available,current,available?info.availableVersionCode():0);
                })
                .addOnFailureListener(error -> {handler.removeCallbacks(timeout);resolveStatus(call,done,true,false,current,0);});
        } catch (PackageManager.NameNotFoundException | RuntimeException ignored) {
            resolveStatus(call,done,false,false,0,0);
        }
    }
    @PluginMethod
    public void openPlayStore(PluginCall call) {
        if (LocationService.isTrackingActive()) { call.reject("Finish the current duty before updating."); return; }
        try {
            Intent i = new Intent(Intent.ACTION_VIEW, Uri.parse("market://details?id="+getContext().getPackageName()));
            i.setPackage(PLAY);getActivity().startActivity(i);call.resolve();
        } catch (RuntimeException ignored) { call.reject("Google Play is unavailable."); }
    }
    @PluginMethod
    public void permissionEnvironment(PluginCall call) {
        JSObject result = new JSObject();
        LocationManager location = (LocationManager) getContext().getSystemService(Context.LOCATION_SERVICE);
        if (location != null) result.put("locationEnabled", LocationManagerCompat.isLocationEnabled(location));
        boolean notifications = NotificationManagerCompat.from(getContext()).areNotificationsEnabled();
        if (notifications && Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationManager manager = (NotificationManager) getContext().getSystemService(Context.NOTIFICATION_SERVICE);
            if (manager != null) {
                NotificationChannel updates = manager.getNotificationChannel("captain_updates");
                NotificationChannel safety = manager.getNotificationChannel("captain_safety");
                notifications = (updates == null || updates.getImportance() != NotificationManager.IMPORTANCE_NONE)
                    && (safety == null || safety.getImportance() != NotificationManager.IMPORTANCE_NONE);
            }
        }
        result.put("notificationsEnabled", notifications);
        // ACCESS_NETWORK_STATE is already a normal install permission in the
        // merged app manifest. No dialog or new access is needed.
        try {
            ConnectivityManager connectivity = (ConnectivityManager) getContext().getSystemService(Context.CONNECTIVITY_SERVICE);
            if (connectivity != null) {
                NetworkCapabilities network = connectivity.getNetworkCapabilities(connectivity.getActiveNetwork());
                result.put("networkConnected", network != null && network.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET));
            }
        } catch (RuntimeException ignored) { /* WebView connection indicator remains available. */ }
        call.resolve(result);
    }
    @PluginMethod
    public void openLocationSettings(PluginCall call) {
        try {
            getActivity().startActivity(new Intent(Settings.ACTION_LOCATION_SOURCE_SETTINGS));
            call.resolve();
        } catch (RuntimeException ignored) { call.reject("Location settings are unavailable."); }
    }
    @PluginMethod
    public void openNotificationSettings(PluginCall call) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) { openSettings(call); return; }
        try {
            Intent i = new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS);
            i.putExtra(Settings.EXTRA_APP_PACKAGE, getContext().getPackageName());
            getActivity().startActivity(i); call.resolve();
        } catch (RuntimeException ignored) { call.reject("Notification settings are unavailable."); }
    }
    @PluginMethod
    public void openSettings(PluginCall call) {
        try {
            Intent i = new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS,Uri.fromParts("package",getContext().getPackageName(),null));
            getActivity().startActivity(i);call.resolve();
        } catch (RuntimeException ignored) { call.reject("Device settings are unavailable."); }
    }
}
