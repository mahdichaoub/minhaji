package com.mahdicorp.manhaji;

import android.content.ContentResolver;
import android.content.ContentUris;
import android.content.ContentValues;
import android.content.Context;
import android.content.SharedPreferences;
import android.database.Cursor;
import android.net.Uri;
import android.os.Build;
import android.os.Environment;
import android.provider.MediaStore;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/**
 * Keeps the progress safe on the phone (D-KEEP-1). The page (src/native/keep.ts) sends:
 * - save: one copy of every saved record, written to the app's own files (files/manhaji-data.json). Android never
 *   clears this folder on its own, unlike the web view's storage; only "Clear data" or removing the app does.
 * - load: that copy, read at launch, so the page can put the records back if the web view lost them.
 * - backup: the day's backup file (again when the app is left after a change), written to the phone's Documents/Manhaji folder through MediaStore (Android 10
 *   and later, no permission needed). Files there stay when the app is removed. The newest `keep` files made by
 *   the app are kept; older ones it made are removed. On Android 8 and 9 nothing is written (saved: false).
 * Every write runs on one background thread, in order, so a later copy never lands before an earlier one.
 */
@CapacitorPlugin(name = "Keep")
public class KeepPlugin extends Plugin {

    private static final String COPY = "manhaji-data.json";
    private static final String AUTO_PREFIX = "manhaji-auto-";
    /** The name and address of the last backup file this install made. */
    private static final String MADE = "manhaji.keep";
    private final ExecutorService worker = Executors.newSingleThreadExecutor();

    @PluginMethod
    public void save(PluginCall call) {
        String text = call.getString("text");
        if (text == null) {
            call.reject("No text");
            return;
        }
        worker.execute(() -> {
            File dir = getContext().getFilesDir();
            File tmp = new File(dir, COPY + ".tmp");
            File dest = new File(dir, COPY);
            try (FileOutputStream out = new FileOutputStream(tmp)) {
                out.write(text.getBytes(StandardCharsets.UTF_8));
                out.getFD().sync();
            } catch (IOException e) {
                call.reject("Not saved", e);
                return;
            }
            // the new copy replaces the old one whole, so a cut-off write never leaves half a copy
            if (!tmp.renameTo(dest)) {
                call.reject("Not saved");
                return;
            }
            call.resolve();
        });
    }

    @PluginMethod
    public void load(PluginCall call) {
        worker.execute(() -> {
            JSObject ret = new JSObject();
            File f = new File(getContext().getFilesDir(), COPY);
            if (f.isFile()) {
                try (InputStream in = new FileInputStream(f)) {
                    ret.put("text", readAll(in));
                } catch (IOException e) {
                    // no copy to give: the page starts as it is
                }
            }
            call.resolve(ret);
        });
    }

    @PluginMethod
    public void backup(PluginCall call) {
        String name = call.getString("name");
        String text = call.getString("text");
        int keep = Math.max(1, call.getInt("keep", 7));
        if (name == null || text == null || !name.startsWith(AUTO_PREFIX) || name.contains("/")) {
            call.reject("Bad file");
            return;
        }
        worker.execute(() -> {
            JSObject ret = new JSObject();
            ret.put("saved", Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q && writePublic(name, text, keep));
            call.resolve(ret);
        });
    }

    private boolean writePublic(String name, String text, int keep) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q) return false;
        try {
            ContentResolver cr = getContext().getContentResolver();
            Uri files = MediaStore.Files.getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY);
            String folder = Environment.DIRECTORY_DOCUMENTS + "/Manhaji/";
            String where = MediaStore.MediaColumns.RELATIVE_PATH + "=? AND " + MediaStore.MediaColumns.DISPLAY_NAME;
            // Only the file this install made for the day is written again. After "Clear data" or a reinstall the app
            // starts empty, so an older file of the same day stays whole and a new one is made beside it (D-BRING-1).
            SharedPreferences made = getContext().getSharedPreferences(MADE, Context.MODE_PRIVATE);
            String uri = name.equals(made.getString("name", null)) ? made.getString("uri", null) : null;
            if (uri == null || !write(cr, Uri.parse(uri), text)) {
                ContentValues v = new ContentValues();
                v.put(MediaStore.MediaColumns.DISPLAY_NAME, name);
                v.put(MediaStore.MediaColumns.MIME_TYPE, "application/json");
                v.put(MediaStore.MediaColumns.RELATIVE_PATH, folder);
                Uri target = cr.insert(files, v);
                if (target == null) return false;
                if (!write(cr, target, text)) {
                    cr.delete(target, null, null);
                    return false;
                }
                made.edit().putString("name", name).putString("uri", target.toString()).apply();
            }
            // keep the newest files the app made (names carry the date, so the name order is the date order)
            try (Cursor c = cr.query(files, new String[] { MediaStore.MediaColumns._ID }, where + " LIKE ?",
                    new String[] { folder, AUTO_PREFIX + "%" }, MediaStore.MediaColumns.DISPLAY_NAME + " DESC")) {
                int i = 0;
                while (c != null && c.moveToNext()) {
                    if (i++ >= keep) cr.delete(ContentUris.withAppendedId(files, c.getLong(0)), null, null);
                }
            }
            return true;
        } catch (Exception e) {
            return false;
        }
    }

    /** False when the file is gone or the phone refuses it. */
    private static boolean write(ContentResolver cr, Uri target, String text) {
        try (OutputStream out = cr.openOutputStream(target, "wt")) {
            if (out == null) return false;
            out.write(text.getBytes(StandardCharsets.UTF_8));
            return true;
        } catch (IOException | RuntimeException e) {
            return false;
        }
    }

    private static String readAll(InputStream in) throws IOException {
        ByteArrayOutputStream buf = new ByteArrayOutputStream();
        byte[] b = new byte[8192];
        int n;
        while ((n = in.read(b)) > 0) buf.write(b, 0, n);
        return buf.toString(StandardCharsets.UTF_8.name());
    }
}
