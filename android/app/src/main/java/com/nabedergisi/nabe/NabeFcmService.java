package com.nabedergisi.nabe;

import com.google.firebase.messaging.FirebaseMessaging;
import com.google.firebase.messaging.FirebaseMessagingService;
import com.google.firebase.messaging.RemoteMessage;

import java.util.Map;

public class NabeFcmService extends FirebaseMessagingService {
    public static final String TOPIC_UPDATES = "nabe_updates";

    public static void subscribeToUpdates() {
        try {
            FirebaseMessaging.getInstance().subscribeToTopic(TOPIC_UPDATES);
        } catch (Throwable ignored) {
        }
    }

    @Override
    public void onNewToken(String token) {
        super.onNewToken(token);
        subscribeToUpdates();
    }

    @Override
    public void onMessageReceived(RemoteMessage remoteMessage) {
        if (remoteMessage == null) return;
        Map<String, String> data = remoteMessage.getData();
        if (data == null || data.isEmpty()) return;

        // Silent data-only push: update 1x1 home screen badge immediately with ZERO notifications
        String unreadStr = data.get("unread");
        if (unreadStr != null && !unreadStr.trim().isEmpty()) {
            try {
                int count = Integer.parseInt(unreadStr.trim());
                NabeWidgetProvider.updateBadge(getApplicationContext(), Math.max(0, count));
                return;
            } catch (Throwable ignored) {
            }
        }

        // Fallback: fetch live unread count directly from GitHub
        try {
            UnreadCheckJobService.checkGitHubUnread(getApplicationContext());
        } catch (Throwable ignored) {
        }
    }
}
