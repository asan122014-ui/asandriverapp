package com.asan.driver;

import android.content.Intent;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import android.os.Handler;
import android.os.Looper;
import android.provider.Settings;
import androidx.core.content.pm.PackageInfoCompat;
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
    public void openSettings(PluginCall call) {
        try {
            Intent i = new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS,Uri.fromParts("package",getContext().getPackageName(),null));
            getActivity().startActivity(i);call.resolve();
        } catch (RuntimeException ignored) { call.reject("Device settings are unavailable."); }
    }
}
