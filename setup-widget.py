import os

PKG_PATH = "android/app/src/main/java/com/obyspsf/ubicacion"
RES_LAYOUT = "android/app/src/main/res/layout"
RES_XML = "android/app/src/main/res/xml"
RES_DRAWABLE = "android/app/src/main/res/drawable"
MANIFEST = "android/app/src/main/AndroidManifest.xml"

os.makedirs(PKG_PATH, exist_ok=True)
os.makedirs(RES_LAYOUT, exist_ok=True)
os.makedirs(RES_XML, exist_ok=True)
os.makedirs(RES_DRAWABLE, exist_ok=True)

with open(f"{RES_DRAWABLE}/widget_bg.xml", "w", encoding="utf-8") as f:
    f.write("""<?xml version="1.0" encoding="utf-8"?>
<shape xmlns:android="http://schemas.android.com/apk/res/android" android:shape="rectangle">
    <solid android:color="#172b3a" />
    <corners android:radius="20dp" />
    <stroke android:width="2dp" android:color="#087f5b" />
</shape>
""")

with open(f"{RES_DRAWABLE}/widget_card_bg.xml", "w", encoding="utf-8") as f:
    f.write("""<?xml version="1.0" encoding="utf-8"?>
<shape xmlns:android="http://schemas.android.com/apk/res/android" android:shape="rectangle">
    <solid android:color="#20384a" />
    <corners android:radius="12dp" />
</shape>
""")

with open(f"{RES_DRAWABLE}/btn_green.xml", "w", encoding="utf-8") as f:
    f.write("""<?xml version="1.0" encoding="utf-8"?>
<shape xmlns:android="http://schemas.android.com/apk/res/android" android:shape="rectangle">
    <solid android:color="#087f5b" />
    <corners android:radius="10dp" />
</shape>
""")

with open(f"{RES_DRAWABLE}/btn_red.xml", "w", encoding="utf-8") as f:
    f.write("""<?xml version="1.0" encoding="utf-8"?>
<shape xmlns:android="http://schemas.android.com/apk/res/android" android:shape="rectangle">
    <solid android:color="#7f1d1d" />
    <corners android:radius="10dp" />
</shape>
""")

with open(f"{RES_LAYOUT}/location_widget.xml", "w", encoding="utf-8") as f:
    f.write("""<?xml version="1.0" encoding="utf-8"?>
<LinearLayout xmlns:android="http://schemas.android.com/apk/res/android"
    android:layout_width="match_parent"
    android:layout_height="match_parent"
    android:background="@drawable/widget_bg"
    android:orientation="vertical"
    android:padding="14dp">

    <LinearLayout
        android:layout_width="match_parent"
        android:layout_height="wrap_content"
        android:gravity="center_vertical"
        android:orientation="horizontal">

        <LinearLayout
            android:layout_width="0dp"
            android:layout_height="wrap_content"
            android:layout_weight="1"
            android:orientation="vertical">

            <TextView
                android:layout_width="wrap_content"
                android:layout_height="wrap_content"
                android:text="UBICACION EN VIVO"
                android:textColor="#FFFFFF"
                android:textSize="13sp"
                android:textStyle="bold" />

            <TextView
                android:id="@+id/widget_updated"
                android:layout_width="wrap_content"
                android:layout_height="wrap_content"
                android:text="Toca para actualizar"
                android:textColor="#94a3b8"
                android:textSize="10sp" />
        </LinearLayout>

        <TextView
            android:id="@+id/widget_status_badge"
            android:layout_width="wrap_content"
            android:layout_height="wrap_content"
            android:background="@drawable/widget_card_bg"
            android:paddingLeft="10dp"
            android:paddingTop="4dp"
            android:paddingRight="10dp"
            android:paddingBottom="4dp"
            android:text="Inactivo"
            android:textColor="#cbd5e1"
            android:textSize="11sp"
            android:textStyle="bold" />
    </LinearLayout>

    <LinearLayout
        android:layout_width="match_parent"
        android:layout_height="wrap_content"
        android:layout_marginTop="10dp"
        android:background="@drawable/widget_card_bg"
        android:orientation="vertical"
        android:padding="10dp">

        <TextView
            android:id="@+id/widget_user_count"
            android:layout_width="wrap_content"
            android:layout_height="wrap_content"
            android:text="0 en linea"
            android:textColor="#6ee7b7"
            android:textSize="12sp"
            android:textStyle="bold" />

        <TextView
            android:id="@+id/widget_user_names"
            android:layout_width="match_parent"
            android:layout_height="wrap_content"
            android:layout_marginTop="3dp"
            android:ellipsize="end"
            android:maxLines="1"
            android:text="Abre la app para sincronizar"
            android:textColor="#e2e8f0"
            android:textSize="12sp" />
    </LinearLayout>

    <LinearLayout
        android:layout_width="match_parent"
        android:layout_height="wrap_content"
        android:layout_marginTop="10dp"
        android:orientation="horizontal">

        <Button
            android:id="@+id/widget_btn_toggle"
            android:layout_width="0dp"
            android:layout_height="38dp"
            android:layout_marginEnd="6dp"
            android:layout_weight="1"
            android:background="@drawable/btn_green"
            android:text="ACTIVAR GPS"
            android:textColor="#FFFFFF"
            android:textSize="11sp"
            android:textStyle="bold" />

        <Button
            android:id="@+id/widget_btn_map"
            android:layout_width="0dp"
            android:layout_height="38dp"
            android:layout_marginStart="6dp"
            android:layout_weight="1"
            android:background="@drawable/btn_green"
            android:text="ABRIR MAPA"
            android:textColor="#FFFFFF"
            android:textSize="11sp"
            android:textStyle="bold" />
    </LinearLayout>
</LinearLayout>
""")

with open(f"{RES_XML}/location_widget_info.xml", "w", encoding="utf-8") as f:
    f.write("""<?xml version="1.0" encoding="utf-8"?>
<appwidget-provider xmlns:android="http://schemas.android.com/apk/res/android"
    android:minWidth="250dp"
    android:minHeight="110dp"
    android:targetCellWidth="4"
    android:targetCellHeight="2"
    android:updatePeriodMillis="1800000"
    android:initialLayout="@layout/location_widget"
    android:resizeMode="horizontal|vertical"
    android:widgetCategory="home_screen" />
""")

with open(f"{PKG_PATH}/LocationWidgetProvider.java", "w", encoding="utf-8") as f:
    f.write("""package com.obyspsf.ubicacion;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.graphics.Color;
import android.net.Uri;
import android.widget.RemoteViews;

public class LocationWidgetProvider extends AppWidgetProvider {

    public static void updateAllWidgets(Context context) {
        AppWidgetManager manager = AppWidgetManager.getInstance(context);
        int[] ids = manager.getAppWidgetIds(new ComponentName(context, LocationWidgetProvider.class));
        for (int id : ids) {
            updateAppWidget(context, manager, id);
        }
    }

    static void updateAppWidget(Context context, AppWidgetManager manager, int appWidgetId) {
        SharedPreferences prefs = context.getSharedPreferences("WidgetPrefs", Context.MODE_PRIVATE);
        boolean isSharing = prefs.getBoolean("isSharing", false);
        int count = prefs.getInt("count", 0);
        String names = prefs.getString("names", "Sin datos aun");
        String updatedAt = prefs.getString("updatedAt", "--:--");

        RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.location_widget);

        if (isSharing) {
            views.setTextViewText(R.id.widget_status_badge, "Activo");
            views.setTextColor(R.id.widget_status_badge, Color.parseColor("#6ee7b7"));
            views.setTextViewText(R.id.widget_btn_toggle, "DETENER GPS");
            views.setInt(R.id.widget_btn_toggle, "setBackgroundResource", R.drawable.btn_red);
        } else {
            views.setTextViewText(R.id.widget_status_badge, "Detenido");
            views.setTextColor(R.id.widget_status_badge, Color.parseColor("#cbd5e1"));
            views.setTextViewText(R.id.widget_btn_toggle, "ACTIVAR GPS");
            views.setInt(R.id.widget_btn_toggle, "setBackgroundResource", R.drawable.btn_green);
        }

        views.setTextViewText(R.id.widget_user_count, count + " en linea");
        views.setTextViewText(R.id.widget_user_names, names);
        views.setTextViewText(R.id.widget_updated, "Actualizado: " + updatedAt);

        Intent mapIntent = new Intent(context, MainActivity.class);
        mapIntent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        PendingIntent mapPending = PendingIntent.getActivity(
            context, 1, mapIntent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );
        views.setOnClickPendingIntent(R.id.widget_btn_map, mapPending);

        Intent toggleIntent = new Intent(context, MainActivity.class);
        toggleIntent.setAction(Intent.ACTION_VIEW);
        toggleIntent.setData(Uri.parse("https://obyspsf.github.io/ubicacion-en-vivo/?widgetAction=toggle"));
        toggleIntent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        PendingIntent togglePending = PendingIntent.getActivity(
            context, 2, toggleIntent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );
        views.setOnClickPendingIntent(R.id.widget_btn_toggle, togglePending);

        manager.updateAppWidget(appWidgetId, views);
    }

    @Override
    public void onUpdate(Context context, AppWidgetManager appWidgetManager, int[] appWidgetIds) {
        for (int appWidgetId : appWidgetIds) {
            updateAppWidget(context, appWidgetManager, appWidgetId);
        }
    }
}
""")

main_act = f"{PKG_PATH}/MainActivity.java"
with open(main_act, "w", encoding="utf-8") as f:
    f.write("""package com.obyspsf.ubicacion;

import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.net.Uri;
import android.webkit.JavascriptInterface;
import com.getcapacitor.BridgeActivity;
import org.json.JSONObject;

public class MainActivity extends BridgeActivity {
    @Override
    public void onStart() {
        super.onStart();
        if (this.bridge != null && this.bridge.getWebView() != null) {
            this.bridge.getWebView().addJavascriptInterface(new WidgetBridge(this), "AndroidWidgetBridge");
        }
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        Uri data = intent != null ? intent.getData() : null;
        if (data != null && this.bridge != null && this.bridge.getWebView() != null) {
            this.bridge.getWebView().loadUrl(data.toString());
        }
    }

    public static class WidgetBridge {
        Context context;
        WidgetBridge(Context ctx) { this.context = ctx; }

        @JavascriptInterface
        public void updateWidget(String jsonPayload) {
            try {
                JSONObject obj = new JSONObject(jsonPayload);
                SharedPreferences.Editor editor = context.getSharedPreferences("WidgetPrefs", Context.MODE_PRIVATE).edit();
                editor.putBoolean("isSharing", obj.optBoolean("isSharing", false));
                editor.putInt("count", obj.optInt("count", 0));
                editor.putString("names", obj.optString("names", ""));
                editor.putString("updatedAt", obj.optString("updatedAt", ""));
                editor.apply();
                LocationWidgetProvider.updateAllWidgets(context);
            } catch (Exception e) {
                e.printStackTrace();
            }
        }
    }
}
""")

with open(MANIFEST, "r", encoding="utf-8") as f:
    manifest_content = f.read()

perms_xml = """
    <uses-permission android:name="android.permission.ACCESS_COARSE_LOCATION" />
    <uses-permission android:name="android.permission.ACCESS_FINE_LOCATION" />
    <uses-permission android:name="android.permission.ACCESS_BACKGROUND_LOCATION" />
    <uses-permission android:name="android.permission.FOREGROUND_SERVICE" />
    <uses-permission android:name="android.permission.FOREGROUND_SERVICE_LOCATION" />
    <uses-permission android:name="android.permission.WAKE_LOCK" />
"""

service_and_receiver_xml = """
        <service
            android:name="com.equimaps.capacitor_background_geolocation.BackgroundGeolocationService"
            android:enabled="true"
            android:exported="true"
            android:foregroundServiceType="location" />

        <receiver
            android:name=".LocationWidgetProvider"
            android:exported="true">
            <intent-filter>
                <action android:name="android.appwidget.action.APPWIDGET_UPDATE" />
            </intent-filter>
            <meta-data
                android:name="android.appwidget.provider"
                android:resource="@xml/location_widget_info" />
        </receiver>
"""

if "ACCESS_BACKGROUND_LOCATION" not in manifest_content:
    manifest_content = manifest_content.replace("<application", perms_xml + "\n    <application", 1)

if "LocationWidgetProvider" not in manifest_content:
    manifest_content = manifest_content.replace("</application>", service_and_receiver_xml + "\n    </application>", 1)

with open(MANIFEST, "w", encoding="utf-8") as f:
    f.write(manifest_content)

print("Permisos y Widget Android configurados correctamente.")
