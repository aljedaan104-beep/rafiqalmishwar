package com.fadaa4.rafiq;

import android.view.WindowManager;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

// يمنع لقطة الشاشة وتسجيلها طول ما اللايف مفتوح (الصورة تطلع سوداء)، ويرجع الوضع الطبيعي لما يتقفل
@CapacitorPlugin(name = "RafiqSecure")
public class RafiqSecurePlugin extends Plugin {
    @PluginMethod
    public void set(PluginCall call) {
        final boolean on = Boolean.TRUE.equals(call.getBoolean("on", false));
        getActivity().runOnUiThread(() -> {
            if (on) getActivity().getWindow().addFlags(WindowManager.LayoutParams.FLAG_SECURE);
            else getActivity().getWindow().clearFlags(WindowManager.LayoutParams.FLAG_SECURE);
            JSObject r = new JSObject();
            r.put("captured", false);
            call.resolve(r);
        });
    }
}
