package com.apexoratechnologies.docora;

import android.app.Activity;
import android.content.ClipData;
import android.content.ContentResolver;
import android.content.Context;
import android.content.Intent;
import android.database.Cursor;
import android.net.Uri;
import android.provider.OpenableColumns;
import android.webkit.MimeTypeMap;

import androidx.activity.result.ActivityResult;
import androidx.activity.OnBackPressedCallback;
import androidx.activity.ComponentActivity;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Logger;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;
import java.util.UUID;

@CapacitorPlugin(name = "DocumentBridge")
public class DocumentBridgePlugin extends Plugin {

    private static final String TAG = "DocumentBridge";
    private static final String EVENT_HARDWARE_BACK = "hardwareBackButton";
    private static DocumentBridgePlugin instance;
    private static JSObject pendingLaunchDocument = null;
    private OnBackPressedCallback nativeBackCallback;

    @Override
    public void load() {
        super.load();
        instance = this;
        Logger.info(TAG, "DocumentBridgePlugin loaded successfully.");

        Activity activity = getActivity();
        if (activity instanceof ComponentActivity) {
            ComponentActivity compActivity = (ComponentActivity) activity;
            nativeBackCallback = new OnBackPressedCallback(true) {
                @Override
                public void handleOnBackPressed() {
                    boolean hasListeners = hasListeners(EVENT_HARDWARE_BACK);
                    if (hasListeners) {
                        JSObject data = new JSObject();
                        data.put("canGoBack", bridge != null && bridge.getWebView() != null && bridge.getWebView().canGoBack());
                        notifyListeners(EVENT_HARDWARE_BACK, data, true);
                    } else {
                        // If no custom listener registered, delegate to default
                        setEnabled(false);
                        activity.onBackPressed();
                        setEnabled(true);
                    }
                }
            };
            compActivity.getOnBackPressedDispatcher().addCallback(compActivity, nativeBackCallback);
            Logger.info(TAG, "Hardware back button listener registered on OnBackPressedDispatcher.");
        }
    }

    @Override
    protected void handleOnDestroy() {
        super.handleOnDestroy();
        if (nativeBackCallback != null) {
            nativeBackCallback.remove();
            nativeBackCallback = null;
        }
        instance = null;
    }

    /**
     * Programmatically exits the Android application.
     */
    @PluginMethod
    public void exitApp(PluginCall call) {
        Activity activity = getActivity();
        if (activity != null) {
            activity.finish();
        }
        call.resolve();
    }

    /**
     * Minimizes the application to background.
     */
    @PluginMethod
    public void minimizeApp(PluginCall call) {
        Activity activity = getActivity();
        if (activity != null) {
            activity.moveTaskToBack(true);
        }
        call.resolve();
    }

    /**
     * Called by React on startup to fetch any pending document opened via ACTION_VIEW
     * while the app was cold-starting.
     */
    @PluginMethod
    public void getInitialDocument(PluginCall call) {
        JSObject ret = new JSObject();
        if (pendingLaunchDocument != null) {
            ret.put("document", pendingLaunchDocument);
            pendingLaunchDocument = null;
        } else {
            ret.put("document", null);
        }
        call.resolve(ret);
    }

    /**
     * Launches Android Storage Access Framework (SAF) document picker
     * allowing explicit multi-document selection of supported formats.
     */
    @PluginMethod
    public void openDocumentPicker(PluginCall call) {
        Intent intent = new Intent(Intent.ACTION_OPEN_DOCUMENT);
        intent.addCategory(Intent.CATEGORY_OPENABLE);
        intent.setType("*/*");

        String[] mimes = new String[] {
            "application/pdf",
            "application/msword",
            "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
            "application/vnd.ms-excel",
            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            "application/vnd.ms-powerpoint",
            "application/vnd.openxmlformats-officedocument.presentationml.presentation",
            "image/jpeg",
            "image/png"
        };
        intent.putExtra(Intent.EXTRA_MIME_TYPES, mimes);
        intent.putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true);

        startActivityForResult(call, intent, "handleDocumentPickerResult");
    }

    @ActivityCallback
    private void handleDocumentPickerResult(PluginCall call, ActivityResult result) {
        if (call == null) return;

        if (result.getResultCode() != Activity.RESULT_OK || result.getData() == null) {
            JSObject ret = new JSObject();
            ret.put("documents", new JSArray());
            ret.put("cancelled", true);
            call.resolve(ret);
            return;
        }

        Intent data = result.getData();
        JSArray importedDocuments = new JSArray();
        Context context = getContext();

        try {
            if (data.getClipData() != null) {
                ClipData clipData = data.getClipData();
                for (int i = 0; i < clipData.getItemCount(); i++) {
                    Uri uri = clipData.getItemAt(i).getUri();
                    takePersistablePermission(context, uri, data.getFlags());
                    JSObject doc = importUriToInternalStorage(context, uri);
                    if (doc != null) {
                        importedDocuments.put(doc);
                    }
                }
            } else if (data.getData() != null) {
                Uri uri = data.getData();
                takePersistablePermission(context, uri, data.getFlags());
                JSObject doc = importUriToInternalStorage(context, uri);
                if (doc != null) {
                    importedDocuments.put(doc);
                }
            }

            JSObject ret = new JSObject();
            ret.put("documents", importedDocuments);
            ret.put("cancelled", false);
            call.resolve(ret);
        } catch (Exception e) {
            Logger.error(TAG, "Error processing picked documents", e);
            call.reject("Failed to import picked documents: " + e.getMessage());
        }
    }

    /**
     * Imports a specific document URI into internal app-private storage.
     */
    @PluginMethod
    public void importUri(PluginCall call) {
        String uriStr = call.getString("uri");
        if (uriStr == null || uriStr.isEmpty()) {
            call.reject("URI must be provided");
            return;
        }

        try {
            Uri uri = Uri.parse(uriStr);
            JSObject doc = importUriToInternalStorage(getContext(), uri);
            if (doc != null) {
                JSObject ret = new JSObject();
                ret.put("document", doc);
                call.resolve(ret);
            } else {
                call.reject("Could not read or copy document from URI");
            }
        } catch (Exception e) {
            call.reject("Failed to import URI: " + e.getMessage());
        }
    }

    /**
     * Securely deletes an internal private document file.
     */
    @PluginMethod
    public void deleteFile(PluginCall call) {
        String path = call.getString("path");
        if (path == null || path.isEmpty()) {
            call.reject("File path required");
            return;
        }

        try {
            File targetFile = new File(path);
            File internalDocsDir = new File(getContext().getFilesDir(), "documents");

            // Security guard: Ensure target is inside app's private files directory
            if (targetFile.exists() && targetFile.getCanonicalPath().startsWith(internalDocsDir.getCanonicalPath())) {
                boolean deleted = targetFile.delete();
                JSObject ret = new JSObject();
                ret.put("deleted", deleted);
                call.resolve(ret);
            } else {
                // If file doesn't exist or not in private dir, return success so DB record can still be cleaned
                JSObject ret = new JSObject();
                ret.put("deleted", true);
                call.resolve(ret);
            }
        } catch (Exception e) {
            call.reject("Failed to delete file: " + e.getMessage());
        }
    }

    /**
     * Called from MainActivity when an ACTION_VIEW or ACTION_SEND intent arrives.
     */
    public static void handleIncomingIntent(Context context, Intent intent, boolean isColdStart) {
        if (intent == null) return;

        Uri targetUri = null;
        String action = intent.getAction();

        if (Intent.ACTION_VIEW.equals(action)) {
            targetUri = intent.getData();
        } else if (Intent.ACTION_SEND.equals(action)) {
            targetUri = intent.getParcelableExtra(Intent.EXTRA_STREAM);
        }

        if (targetUri == null) return;

        takePersistablePermission(context, targetUri, intent.getFlags());
        JSObject docData = importUriToInternalStorage(context, targetUri);

        if (docData == null) {
            Logger.warn(TAG, "Unable to import incoming intent URI: " + targetUri);
            return;
        }

        if (isColdStart || instance == null) {
            pendingLaunchDocument = docData;
            Logger.info(TAG, "Cached incoming document for cold launch: " + docData.getString("name"));
        } else {
            instance.notifyListeners("incomingDocument", docData, true);
            Logger.info(TAG, "Dispatched incomingDocument event to React: " + docData.getString("name"));
        }
    }

    /**
     * Safely attempts to take persistable URI permission if available.
     */
    private static void takePersistablePermission(Context context, Uri uri, int flags) {
        try {
            int takeFlags = flags & (Intent.FLAG_GRANT_READ_URI_PERMISSION);
            if (takeFlags != 0 && uri != null && "content".equals(uri.getScheme())) {
                context.getContentResolver().takePersistableUriPermission(uri, takeFlags);
            }
        } catch (Exception ignored) {
            // Some providers do not support persistable permissions; stream copy guarantees persistence.
        }
    }

    /**
     * Core stream-based importer.
     * Reads from ContentResolver stream and writes into app-private internal storage.
     */
    public static JSObject importUriToInternalStorage(Context context, Uri uri) {
        if (uri == null) return null;

        ContentResolver resolver = context.getContentResolver();
        String originalName = "Document";
        long sizeBytes = 0;
        String mimeType = resolver.getType(uri);

        // 1. Resolve Display Name and File Size via ContentResolver query
        try (Cursor cursor = resolver.query(uri, null, null, null, null)) {
            if (cursor != null && cursor.moveToFirst()) {
                int nameIdx = cursor.getColumnIndex(OpenableColumns.DISPLAY_NAME);
                if (nameIdx != -1) {
                    String queryName = cursor.getString(nameIdx);
                    if (queryName != null && !queryName.trim().isEmpty()) {
                        originalName = queryName;
                    }
                }
                int sizeIdx = cursor.getColumnIndex(OpenableColumns.SIZE);
                if (sizeIdx != -1 && !cursor.isNull(sizeIdx)) {
                    sizeBytes = cursor.getLong(sizeIdx);
                }
            }
        } catch (Exception e) {
            Logger.warn(TAG, "Cursor query error for URI: " + uri + " - " + e.getMessage());
        }

        // Fallback for name from URI path if needed
        if ("Document".equals(originalName)) {
            String lastSegment = uri.getLastPathSegment();
            if (lastSegment != null && !lastSegment.trim().isEmpty()) {
                originalName = lastSegment;
            }
        }

        // Infer extension if missing from name
        String extension = "";
        int dotIndex = originalName.lastIndexOf('.');
        if (dotIndex != -1 && dotIndex < originalName.length() - 1) {
            extension = originalName.substring(dotIndex).toLowerCase();
        } else if (mimeType != null) {
            String guessedExt = MimeTypeMap.getSingleton().getExtensionFromMimeType(mimeType);
            if (guessedExt != null) {
                extension = "." + guessedExt.toLowerCase();
                originalName = originalName + extension;
            }
        }

        // 2. Prepare app-private internal storage directory
        File internalDocsDir = new File(context.getFilesDir(), "documents");
        if (!internalDocsDir.exists()) {
            internalDocsDir.mkdirs();
        }

        // 3. Resolve non-colliding duplicate file name safely
        String baseName = originalName;
        if (!extension.isEmpty() && baseName.endsWith(extension)) {
            baseName = baseName.substring(0, baseName.length() - extension.length());
        }

        File targetFile = new File(internalDocsDir, originalName);
        int duplicateCounter = 1;
        while (targetFile.exists()) {
            String uniqueName = baseName + " (" + duplicateCounter + ")" + extension;
            targetFile = new File(internalDocsDir, uniqueName);
            duplicateCounter++;
        }

        // 4. Stream-copy file into private storage using 16KB buffer
        try (InputStream in = resolver.openInputStream(uri);
             OutputStream out = new FileOutputStream(targetFile)) {

            if (in == null) {
                Logger.error(TAG, "Cannot open InputStream for URI: " + uri, null);
                return null;
            }

            byte[] buffer = new byte[16384];
            int read;
            long copiedTotal = 0;
            while ((read = in.read(buffer)) != -1) {
                out.write(buffer, 0, read);
                copiedTotal += read;
            }
            out.flush();

            if (sizeBytes <= 0) {
                sizeBytes = copiedTotal;
            }
        } catch (Exception e) {
            Logger.error(TAG, "Stream copying failed for: " + originalName, e);
            if (targetFile.exists()) {
                targetFile.delete();
            }
            return null;
        }

        // 5. Categorize document format & metadata
        String cleanExt = extension.startsWith(".") ? extension.substring(1) : extension;
        String type = determineCategoryType(cleanExt, mimeType);
        String formatLabel = cleanExt.isEmpty() ? "DOC" : cleanExt.toUpperCase();

        SimpleDateFormat dateFormat = new SimpleDateFormat("MMM dd, yyyy", Locale.US);
        SimpleDateFormat isoFormat = new SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss'Z'", Locale.US);
        Date now = new Date();

        JSObject doc = new JSObject();
        doc.put("id", "doc_" + System.currentTimeMillis() + "_" + UUID.randomUUID().toString().substring(0, 8));
        doc.put("name", targetFile.getName());
        doc.put("originalFileName", originalName);
        doc.put("type", type);
        doc.put("format", formatLabel);
        doc.put("mimeType", mimeType != null ? mimeType : "application/octet-stream");
        doc.put("size", formatFileSize(sizeBytes));
        doc.put("sizeBytes", sizeBytes);
        doc.put("date", dateFormat.format(now));
        doc.put("createdAt", isoFormat.format(now));
        doc.put("lastOpenedAt", isoFormat.format(now));
        doc.put("isFavorite", false);
        doc.put("path", targetFile.getAbsolutePath());
        doc.put("uri", Uri.fromFile(targetFile).toString());
        doc.put("isImported", true);

        return doc;
    }

    private static String determineCategoryType(String ext, String mimeType) {
        if ("pdf".equals(ext) || (mimeType != null && mimeType.contains("pdf"))) {
            return "pdf";
        }
        if ("doc".equals(ext) || "docx".equals(ext) || (mimeType != null && mimeType.contains("word"))) {
            return "word";
        }
        if ("xls".equals(ext) || "xlsx".equals(ext) || (mimeType != null && (mimeType.contains("excel") || mimeType.contains("spreadsheet")))) {
            return "excel";
        }
        if ("ppt".equals(ext) || "pptx".equals(ext) || (mimeType != null && (mimeType.contains("powerpoint") || mimeType.contains("presentation")))) {
            return "ppt";
        }
        if ("jpg".equals(ext) || "jpeg".equals(ext) || "png".equals(ext) || (mimeType != null && mimeType.startsWith("image/"))) {
            return "image";
        }
        return "file";
    }

    private static String formatFileSize(long bytes) {
        if (bytes <= 0) return "0 B";
        if (bytes < 1024) return bytes + " B";
        int exp = (int) (Math.log(bytes) / Math.log(1024));
        char pre = "KMGTPE".charAt(exp - 1);
        return String.format(Locale.US, "%.1f %cB", bytes / Math.pow(1024, exp), pre);
    }
}
