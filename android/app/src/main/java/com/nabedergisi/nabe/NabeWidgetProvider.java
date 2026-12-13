package com.nabedergisi.nabe;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.view.View;
import android.widget.RemoteViews;

public class NabeWidgetProvider extends AppWidgetProvider {

    @Override
    public void onUpdate(Context context, AppWidgetManager appWidgetManager, int[] appWidgetIds) {
        int count = Prefs.getLastBadgeCount(context);
        for (int widgetId : appWidgetIds) {
            updateSingleWidget(context, appWidgetManager, widgetId, count);
        }
        UnreadCheckJobService.schedule(context);
    }

    public static void updateBadge(Context ctx, int unreadCount) {
        int safeCount = Math.max(0, unreadCount);
        Prefs.setLastBadgeCount(ctx, safeCount);

        // 1. Update all 1x1 Nabe home screen icon widgets (100% notification-free)
        try {
            AppWidgetManager mgr = AppWidgetManager.getInstance(ctx);
            ComponentName cn = new ComponentName(ctx, NabeWidgetProvider.class);
            int[] ids = mgr.getAppWidgetIds(cn);
            if (ids != null) {
                for (int id : ids) {
                    updateSingleWidget(ctx, mgr, id, safeCount);
                }
            }
        } catch (Throwable ignored) {
        }

        // 2. Best-effort silent OEM launcher badge providers (zero notifications)
        trySilentLauncherBadge(ctx, safeCount);
    }

    public static boolean hasAnyWidget(Context ctx) {
        try {
            AppWidgetManager mgr = AppWidgetManager.getInstance(ctx);
            int[] ids = mgr.getAppWidgetIds(new ComponentName(ctx, NabeWidgetProvider.class));
            return ids != null && ids.length > 0;
        } catch (Throwable ignored) {
            return false;
        }
    }

    private static void updateSingleWidget(Context ctx, AppWidgetManager mgr, int widgetId, int count) {
        RemoteViews views = new RemoteViews(ctx.getPackageName(), R.layout.widget_nabe_icon);
        String style = Prefs.getIconStyle(ctx);

        if ("4a".equals(style)) {
            views.setImageViewResource(R.id.widget_icon, R.drawable.ic_widget_nabe_4a);
            views.setInt(R.id.widget_badge, "setBackgroundResource", R.drawable.widget_badge_bg_4a);
            views.setTextColor(R.id.widget_badge, 0xFF0A3820);
        } else {
            views.setImageViewResource(R.id.widget_icon, R.drawable.ic_widget_nabe_2a);
            views.setInt(R.id.widget_badge, "setBackgroundResource", R.drawable.widget_badge_bg_2a);
            views.setTextColor(R.id.widget_badge, 0xFF0A0F10);
        }

        if (count > 0) {
            String label = count > 99 ? "99+" : String.valueOf(count);
            views.setTextViewText(R.id.widget_badge, label);
            views.setViewVisibility(R.id.widget_badge, View.VISIBLE);
        } else {
            views.setViewVisibility(R.id.widget_badge, View.GONE);
        }

        Intent launchIntent = new Intent(ctx, MainActivity.class);
        launchIntent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        PendingIntent pi = PendingIntent.getActivity(
                ctx, 0, launchIntent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        views.setOnClickPendingIntent(R.id.widget_root, pi);

        mgr.updateAppWidget(widgetId, views);
    }

    private static void trySilentLauncherBadge(Context ctx, int count) {
        String pkg = ctx.getPackageName();
        String cls = MainActivity.class.getName();

        // OPPO / ColorOS / Realme silent content provider (works on launchers that allow it)
        try {
            Bundle extras = new Bundle();
            extras.putInt("app_badge_count", count);
            ctx.getContentResolver().call(
                    Uri.parse("content://com.android.badge/badge"),
                    "setAppBadgeCount",
                    null,
                    extras
            );
        } catch (Throwable ignored) {
        }

        // Huawei / Honor silent content provider
        try {
            Bundle extras = new Bundle();
            extras.putString("package", pkg);
            extras.putString("class", cls);
            extras.putInt("badgenumber", count);
            ctx.getContentResolver().call(
                    Uri.parse("content://com.huawei.android.launcher.settings/badge/"),
                    "change_badge",
                    null,
                    extras
            );
        } catch (Throwable ignored) {
        }

        // Samsung legacy broadcast
        try {
            Intent i = new Intent("android.intent.action.BADGE_COUNT_UPDATE");
            i.putExtra("badge_count", count);
            i.putExtra("badge_count_package_name", pkg);
            i.putExtra("badge_count_class_name", cls);
            ctx.sendBroadcast(i);
        } catch (Throwable ignored) {
        }
    }
}
