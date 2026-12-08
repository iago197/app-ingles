package com.iagoanper.appingles;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.widget.RemoteViews;

import org.json.JSONObject;

import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;

/**
 * Widget da tela inicial: sequência de dias, se o dia já contou e a próxima aula.
 * O app grava o resumo na chave "widget" das Preferences (SharedPreferences "CapacitorStorage").
 */
public class LeroWidget extends AppWidgetProvider {

    @Override
    public void onUpdate(Context ctx, AppWidgetManager mgr, int[] ids) {
        for (int id : ids) mgr.updateAppWidget(id, montar(ctx));
    }

    public static void atualizarTodos(Context ctx) {
        AppWidgetManager mgr = AppWidgetManager.getInstance(ctx);
        int[] ids = mgr.getAppWidgetIds(new ComponentName(ctx, LeroWidget.class));
        for (int id : ids) mgr.updateAppWidget(id, montar(ctx));
    }

    private static RemoteViews montar(Context ctx) {
        RemoteViews v = new RemoteViews(ctx.getPackageName(), R.layout.widget_lero);
        int dias = 0;
        boolean contou = false;
        String prox = "";
        try {
            SharedPreferences sp = ctx.getSharedPreferences("CapacitorStorage", Context.MODE_PRIVATE);
            String txt = sp.getString("widget", null);
            if (txt != null) {
                JSONObject j = new JSONObject(txt);
                dias = j.optInt("dias", 0);
                String hoje = new SimpleDateFormat("yyyy-MM-dd", Locale.US).format(new Date());
                contou = hoje.equals(j.optString("dia")) && j.optBoolean("contou", false);
                prox = j.optString("prox", "");
            }
        } catch (Exception ignored) { }
        v.setTextViewText(R.id.wSeq, "🔥 " + dias + (dias == 1 ? " dia" : " dias"));
        v.setTextViewText(R.id.wStatus, contou ? "✓ Hoje já contou" : "Bora praticar 5 minutinhos?");
        v.setTextViewText(R.id.wProx, prox.isEmpty() ? "Toque para abrir" : "Próxima aula: " + prox);
        Intent abrir = new Intent(ctx, MainActivity.class);
        abrir.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        PendingIntent pi = PendingIntent.getActivity(ctx, 0, abrir, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        v.setOnClickPendingIntent(R.id.wRaiz, pi);
        return v;
    }
}
