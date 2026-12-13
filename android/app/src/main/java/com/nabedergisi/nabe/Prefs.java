package com.nabedergisi.nabe;

import android.content.Context;
import android.content.SharedPreferences;

final class Prefs {
    private static final String PREF_NAME = "nabe_native_prefs";
    private static final String KEY_TOKEN = "gh_token";
    private static final String KEY_OWNER = "gh_owner";
    private static final String KEY_REPO = "gh_repo";
    private static final String KEY_ETAG = "last_etag";
    private static final String KEY_LAST_COUNT = "last_badge_count";
    private static final String KEY_ASKED_NOTIF = "asked_notif_perm";

    private Prefs() {}

    private static SharedPreferences sp(Context ctx) {
        return ctx.getApplicationContext().getSharedPreferences(PREF_NAME, Context.MODE_PRIVATE);
    }

    static void saveCredentials(Context ctx, String token, String owner, String repo) {
        String cleanToken = token == null ? "" : token.trim();
        String cleanOwner = (owner == null || owner.trim().isEmpty()) ? "nabedergisi" : owner.trim();
        String cleanRepo = (repo == null || repo.trim().isEmpty()) ? "nabe-sistemi-data" : repo.trim();
        sp(ctx).edit()
                .putString(KEY_TOKEN, cleanToken)
                .putString(KEY_OWNER, cleanOwner)
                .putString(KEY_REPO, cleanRepo)
                .remove(KEY_ETAG)
                .apply();
    }

    static void clearCredentials(Context ctx) {
        sp(ctx).edit()
                .remove(KEY_TOKEN)
                .remove(KEY_ETAG)
                .putInt(KEY_LAST_COUNT, 0)
                .apply();
    }

    static String getToken(Context ctx) {
        return sp(ctx).getString(KEY_TOKEN, "");
    }

    static String getOwner(Context ctx) {
        return sp(ctx).getString(KEY_OWNER, "nabedergisi");
    }

    static String getRepo(Context ctx) {
        return sp(ctx).getString(KEY_REPO, "nabe-sistemi-data");
    }

    static String getEtag(Context ctx) {
        return sp(ctx).getString(KEY_ETAG, "");
    }

    static void setEtag(Context ctx, String etag) {
        sp(ctx).edit().putString(KEY_ETAG, etag == null ? "" : etag).apply();
    }

    static int getLastBadgeCount(Context ctx) {
        return sp(ctx).getInt(KEY_LAST_COUNT, 0);
    }

    static void setLastBadgeCount(Context ctx, int count) {
        sp(ctx).edit().putInt(KEY_LAST_COUNT, Math.max(0, count)).apply();
    }

    static boolean hasAskedNotificationPermission(Context ctx) {
        return sp(ctx).getBoolean(KEY_ASKED_NOTIF, false);
    }

    static void markAskedNotificationPermission(Context ctx) {
        sp(ctx).edit().putBoolean(KEY_ASKED_NOTIF, true).apply();
    }

    static String getIconStyle(Context ctx) {
        String s = sp(ctx).getString("icon_style", "2a");
        return "4a".equals(s) ? "4a" : "2a";
    }

    static void setIconStyle(Context ctx, String style) {
        String clean = "4a".equals(style) ? "4a" : "2a";
        sp(ctx).edit().putString("icon_style", clean).apply();
    }
}
