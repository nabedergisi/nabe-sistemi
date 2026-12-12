package com.nabedergisi.nabe;

import android.app.job.JobInfo;
import android.app.job.JobParameters;
import android.app.job.JobScheduler;
import android.app.job.JobService;
import android.content.ComponentName;
import android.content.Context;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;

public class UnreadCheckJobService extends JobService {
    private static final int JOB_ID = 2001;
    private static final long INTERVAL_MS = 15L * 60L * 1000L; // 15 minutes (Android minimum)

    private volatile Thread workerThread;

    public static void schedule(Context ctx) {
        String token = Prefs.getToken(ctx);
        if (token == null || token.isEmpty()) return;

        JobScheduler js = (JobScheduler) ctx.getSystemService(Context.JOB_SCHEDULER_SERVICE);
        if (js == null) return;

        if (js.getPendingJob(JOB_ID) != null) {
            return;
        }

        ComponentName cn = new ComponentName(ctx.getApplicationContext(), UnreadCheckJobService.class);
        JobInfo job = new JobInfo.Builder(JOB_ID, cn)
                .setPeriodic(INTERVAL_MS)
                .setRequiredNetworkType(JobInfo.NETWORK_TYPE_ANY)
                .setPersisted(true)
                .build();

        try {
            js.schedule(job);
        } catch (Throwable ignored) {
        }
    }

    public static void cancel(Context ctx) {
        JobScheduler js = (JobScheduler) ctx.getSystemService(Context.JOB_SCHEDULER_SERVICE);
        if (js != null) {
            js.cancel(JOB_ID);
        }
    }

    @Override
    public boolean onStartJob(final JobParameters params) {
        workerThread = new Thread(new Runnable() {
            @Override
            public void run() {
                try {
                    checkGitHubUnread(getApplicationContext());
                } catch (Throwable ignored) {
                } finally {
                    jobFinished(params, false);
                }
            }
        });
        workerThread.start();
        return true;
    }

    @Override
    public boolean onStopJob(JobParameters params) {
        Thread t = workerThread;
        if (t != null) t.interrupt();
        return true;
    }

    static void checkGitHubUnread(Context ctx) {
        String token = Prefs.getToken(ctx);
        if (token == null || token.isEmpty()) return;

        String owner = Prefs.getOwner(ctx);
        String repo = Prefs.getRepo(ctx);
        String etag = Prefs.getEtag(ctx);

        HttpURLConnection conn = null;
        try {
            URL url = new URL("https://api.github.com/repos/" + owner + "/" + repo + "/contents/data/categories.json");
            conn = (HttpURLConnection) url.openConnection();
            conn.setRequestMethod("GET");
            conn.setConnectTimeout(15000);
            conn.setReadTimeout(15000);
            conn.setRequestProperty("Authorization", "Bearer " + token);
            conn.setRequestProperty("Accept", "application/vnd.github.raw+json");
            conn.setRequestProperty("X-GitHub-Api-Version", "2022-11-28");
            conn.setRequestProperty("User-Agent", "NabeAndroid/1.0");
            if (etag != null && !etag.isEmpty()) {
                conn.setRequestProperty("If-None-Match", etag);
            }

            int code = conn.getResponseCode();
            if (code == 304) {
                return;
            }
            if (code < 200 || code >= 300) {
                return;
            }

            String newEtag = conn.getHeaderField("ETag");
            StringBuilder sb = new StringBuilder();
            try (BufferedReader br = new BufferedReader(
                    new InputStreamReader(conn.getInputStream(), StandardCharsets.UTF_8))) {
                String line;
                while ((line = br.readLine()) != null) {
                    sb.append(line);
                }
            }

            JSONObject doc = new JSONObject(sb.toString());
            JSONArray cats = doc.optJSONArray("categories");
            int totalUnread = 0;

            if (cats != null) {
                for (int i = 0; i < cats.length(); i++) {
                    JSONObject c = cats.optJSONObject(i);
                    if (c == null) continue;
                    int u = c.optInt("unreadCount", 0);
                    if (u > 0) totalUnread += u;
                }
            }

            if (newEtag != null && !newEtag.isEmpty()) {
                Prefs.setEtag(ctx, newEtag);
            }

            // Silently update 1x1 home screen icon widget badge (ZERO notifications)
            NabeWidgetProvider.updateBadge(ctx, totalUnread);
        } catch (Throwable ignored) {
        } finally {
            if (conn != null) conn.disconnect();
        }
    }
}
