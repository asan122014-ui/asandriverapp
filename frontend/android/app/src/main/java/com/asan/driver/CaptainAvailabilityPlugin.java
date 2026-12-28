package com.asan.driver;

import android.Manifest;
import android.content.Intent;
import android.content.pm.PackageManager;
import androidx.core.content.ContextCompat;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.google.android.gms.location.LocationServices;
import com.google.android.gms.location.Priority;
import com.google.android.gms.tasks.CancellationTokenSource;

@CapacitorPlugin(name="CaptainAvailability")
public class CaptainAvailabilityPlugin extends Plugin {
    private boolean permitted() {
        return ContextCompat.checkSelfPermission(getContext(),Manifest.permission.ACCESS_FINE_LOCATION)==PackageManager.PERMISSION_GRANTED
            || ContextCompat.checkSelfPermission(getContext(),Manifest.permission.ACCESS_COARSE_LOCATION)==PackageManager.PERMISSION_GRANTED;
    }
    @PluginMethod public void getFix(PluginCall call) {
        if(!permitted()){call.reject("Allow location access to go on duty.");return;}
        try {
            LocationServices.getFusedLocationProviderClient(getContext())
                .getCurrentLocation(Priority.PRIORITY_HIGH_ACCURACY,new CancellationTokenSource().getToken())
                .addOnSuccessListener(location -> {
                    if(location==null){call.reject("GPS location unavailable. Turn on location and try again.");return;}
                    JSObject result=new JSObject();
                    result.put("latitude",location.getLatitude());result.put("longitude",location.getLongitude());
                    result.put("accuracy",location.getAccuracy());result.put("timestamp",location.getTime());call.resolve(result);
                }).addOnFailureListener(error->call.reject("GPS location unavailable."));
        } catch(SecurityException e){call.reject("Allow location access to go on duty.");}
    }
    @PluginMethod public void start(PluginCall call){
        String lease=call.getString("lease","");
        if(!permitted()||!lease.matches("[0-9a-f]{64}")){call.reject("Availability cannot start. Check permissions.");return;}
        try{
            Intent intent=new Intent(getContext(),CaptainAvailabilityService.class);
            intent.putExtra("lease",lease);
            ContextCompat.startForegroundService(getContext(),intent);
            call.resolve();
        }catch(SecurityException|IllegalStateException e){call.reject("Keep the app open while going on duty.");}
    }
    @PluginMethod public void stop(PluginCall call){
        getContext().stopService(new Intent(getContext(),CaptainAvailabilityService.class));call.resolve();
    }
    @PluginMethod public void status(PluginCall call){
        JSObject result=new JSObject();result.put("running",CaptainAvailabilityService.running);call.resolve(result);
    }
}