package com.apexoratechnologies.decora;

import android.app.Activity;
import android.content.ClipData;
import android.content.ClipDescription;
import android.content.ContentResolver;
import android.content.Context;
import android.content.Intent;
import android.database.Cursor;
import android.net.Uri;
import android.os.Build;
import android.provider.MediaStore;
import android.provider.OpenableColumns;
import android.view.DragAndDropPermissions;
import android.view.DragEvent;
import android.view.View;
import android.webkit.MimeTypeMap;
import android.webkit.WebView;

import androidx.activity.ComponentActivity;
import androidx.activity.OnBackPressedCallback;
import androidx.activity.result.ActivityResult;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Logger;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.text.SimpleDateFormat;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Date;
import java.util.HashSet;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.UUID;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

@CapacitorPlugin(name = "DocumentBridge")
public class DocumentBridgePlugin extends Plugin {

    private static final String TAG = "DocumentBridge";
    private static final String EVENT_HARDWARE_BACK = "hardwareBackButton";
    private static final String EVENT_DRAG_STATE = "dragStateChange";
    private static final String EVENT_DRAG_DROP = "dragDropResult";
    private static final String EVENT_INCOMING_DOCUMENTS = "incomingDocuments";

    private static final Set<String> SUPPORTED_EXTENSIONS = new HashSet<>(Arrays.asList(
            "pdf", "doc", "docx", "xls", "xlsx", "ppt", "pptx", "jpg", "jpeg", "png", "webp", "gif"
    ));

    private static final Set<String> SUPPORTED_MIMES = new HashSet<>(Arrays.asList(
            "application/pdf",
            "application/msword",
            "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
            "application/vnd.ms-excel",
            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            "application/vnd.ms-powerpoint",
            "application/vnd.openxmlformats-officedocument.presentationml.presentation",
            "image/jpeg",
            "image/jpg",
            "image/png",
            "image/webp",
            "image/gif"
    ));

    private static DocumentBridgePlugin instance;
    private static final List<JSObject> pendingLaunchDocuments = new ArrayList<>();
    private static final List<String> pendingLaunchErrors = new ArrayList<>();
    private final ExecutorService importExecutor = Executors.newSingleThreadExecutor();
    private OnBackPressedCallback nativeBackCallback;
    private View.OnDragListener webViewDragListener;

    private static final class ImportResult {
        final JSObject document;
        final String error;

        ImportResult(JSObject document, String error) {
            this.document = document;
            this.error = error;
        }
    }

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
                        setEnabled(false);
                        activity.onBackPressed();
                        setEnabled(true);
                    }
                }
            };
            compActivity.getOnBackPressedDispatcher().addCallback(compActivity, nativeBackCallback);
            Logger.info(TAG, "Hardware back button listener registered on OnBackPressedDispatcher.");
        }

        registerNativeDragListener();
    }

    private void registerNativeDragListener() {
        Activity activity = getActivity();
        if (activity == null || bridge == null || bridge.getWebView() == null) {
            return;
        }

        final WebView webView = bridge.getWebView();
        webViewDragListener = new View.OnDragListener() {
            private boolean currentDragSupported = true;

            @Override
            public boolean onDrag(View view, DragEvent event) {
                int action = event.getAction();
                switch (action) {
                    case DragEvent.ACTION_DRAG_STARTED: {
                        // Do not intercept drags initiated inside the WebView itself.
                        if (event.getLocalState() != null) {
                            return false;
                        }
                        ClipDescription desc = event.getClipDescription();
                        if (!shouldAcceptDragDescription(desc)) {
                            return false;
                        }
                        currentDragSupported = isPotentiallySupportedClipDescription(desc);
                        emitDragState("started", currentDragSupported, desc);
                        return true;
                    }
                    case DragEvent.ACTION_DRAG_ENTERED: {
                        emitDragState("entered", currentDragSupported, event.getClipDescription());
                        return true;
                    }
                    case DragEvent.ACTION_DRAG_LOCATION: {
                        return true;
                    }
                    case DragEvent.ACTION_DRAG_EXITED: {
                        emitDragState("exited", currentDragSupported, null);
                        return true;
                    }
                    case DragEvent.ACTION_DROP: {
                        ClipData clipData = event.getClipData();
                        List<Uri> droppedUris = extractUrisFromClipData(clipData);
                        if (droppedUris.isEmpty()) {
                            emitDragState("ended", false, null);
                            JSObject emptyResult = new JSObject();
                            emptyResult.put("documents", new JSArray());
                            JSArray errors = new JSArray();
                            errors.put("No readable files were found in the dropped item.");
                            emptyResult.put("errors", errors);
                            notifyListeners(EVENT_DRAG_DROP, emptyResult, true);
                            return true;
                        }

                        DragAndDropPermissions dropPermissions = null;
                        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N) {
                            try {
                                dropPermissions = activity.requestDragAndDropPermissions(event);
                            } catch (Exception e) {
                                Logger.warn(TAG, "requestDragAndDropPermissions failed: " + e.getMessage());
                            }
                        }

                        JSObject importingState = new JSObject();
                        importingState.put("phase", "importing");
                        importingState.put("supported", true);
                        importingState.put("itemCount", droppedUris.size());
                        notifyListeners(EVENT_DRAG_STATE, importingState, false);

                        final Context appContext = activity.getApplicationContext();
                        final DragAndDropPermissions finalDropPermissions = dropPermissions;

                        importExecutor.execute(() -> {
                            JSArray importedDocs = new JSArray();
                            JSArray errors = new JSArray();
                            try {
                                for (Uri uri : droppedUris) {
                                    takePersistablePermission(appContext, uri, Intent.FLAG_GRANT_READ_URI_PERMISSION);
                                    ImportResult res = importUriToInternalStorage(appContext, uri);
                                    if (res.document != null) {
                                        importedDocs.put(res.document);
                                    } else if (res.error != null) {
                                        errors.put(res.error);
                                    }
                                }
                            } finally {
                                if (finalDropPermissions != null && Build.VERSION.SDK_INT >= Build.VERSION_CODES.N) {
                                    try {
                                        finalDropPermissions.release();
                                    } catch (Exception ignored) {
                                    }
                                }
                            }

                            JSObject payload = new JSObject();
                            payload.put("documents", importedDocs);
                            payload.put("errors", errors);
                            notifyListeners(EVENT_DRAG_DROP, payload, true);

                            JSObject endedState = new JSObject();
                            endedState.put("phase", "ended");
                            endedState.put("supported", false);
                            notifyListeners(EVENT_DRAG_STATE, endedState, false);
                        });
                        return true;
                    }
                    case DragEvent.ACTION_DRAG_ENDED: {
                        emitDragState("ended", false, null);
                        return true;
                    }
                    default:
                        return false;
                }
            }
        };

        activity.runOnUiThread(() -> {
            webView.setOnDragListener(webViewDragListener);
            Logger.info(TAG, "Native Android OnDragListener attached to WebView.");
        });
    }

    private void emitDragState(String phase, boolean supported, ClipDescription desc) {
        JSObject data = new JSObject();
        data.put("phase", phase);
        data.put("supported", supported);
        if (desc != null) {
            JSArray mimes = new JSArray();
            for (int i = 0; i < desc.getMimeTypeCount(); i++) {
                mimes.put(desc.getMimeType(i));
            }
            data.put("mimeTypes", mimes);
        }
        notifyListeners(EVENT_DRAG_STATE, data, false);
    }

    private static boolean shouldAcceptDragDescription(ClipDescription desc) {
        if (desc == null || desc.getMimeTypeCount() == 0) {
            return false;
        }
        for (int i = 0; i < desc.getMimeTypeCount(); i++) {
            String mime = desc.getMimeType(i);
            if (mime == null) continue;
            String lower = mime.toLowerCase(Locale.US);
            if (!ClipDescription.MIMETYPE_TEXT_PLAIN.equals(lower)
                    && !ClipDescription.MIMETYPE_TEXT_HTML.equals(lower)) {
                return true;
            }
        }
        return false;
    }

    private static boolean isPotentiallySupportedClipDescription(ClipDescription desc) {
        if (desc == null) return true;
        for (int i = 0; i < desc.getMimeTypeCount(); i++) {
            String mime = desc.getMimeType(i);
            if (mime == null) continue;
            String lower = mime.toLowerCase(Locale.US);
            if ("*/*".equals(lower)
                    || "application/*".equals(lower)
                    || "application/octet-stream".equals(lower)
                    || "text/uri-list".equals(lower)
                    || lower.startsWith("image/")
                    || SUPPORTED_MIMES.contains(lower)) {
                return true;
            }
        }
        return false;
    }

    private static List<Uri> extractUrisFromClipData(ClipData clipData) {
        Set<Uri> uniqueUris = new LinkedHashSet<>();
        if (clipData == null) {
            return new ArrayList<>(uniqueUris);
        }
        for (int i = 0; i < clipData.getItemCount(); i++) {
            ClipData.Item item = clipData.getItemAt(i);
            if (item == null) continue;
            Uri uri = item.getUri();
            if (uri != null) {
                uniqueUris.add(uri);
            } else if (item.getIntent() != null && item.getIntent().getData() != null) {
                uniqueUris.add(item.getIntent().getData());
            }
        }
        return new ArrayList<>(uniqueUris);
    }

    @Override
    protected void handleOnDestroy() {
        super.handleOnDestroy();
        if (bridge != null && bridge.getWebView() != null) {
            bridge.getWebView().setOnDragListener(null);
        }
        webViewDragListener = null;
        if (nativeBackCallback != null) {
            nativeBackCallback.remove();
            nativeBackCallback = null;
        }
        importExecutor.shutdownNow();
        instance = null;
    }

    @PluginMethod
    public void exitApp(PluginCall call) {
        Activity activity = getActivity();
        if (activity != null) {
            activity.finish();
        }
        call.resolve();
    }

    @PluginMethod
    public void minimizeApp(PluginCall call) {
        Activity activity = getActivity();
        if (activity != null) {
            activity.moveTaskToBack(true);
        }
        call.resolve();
    }

    /**
     * Called by React on startup to fetch any pending document(s) opened via
     * ACTION_VIEW, ACTION_SEND, or ACTION_SEND_MULTIPLE while the app was cold-starting.
     */
    @PluginMethod
    public void getInitialDocument(PluginCall call) {
        JSObject ret = new JSObject();
        JSArray docsArray = new JSArray();
        JSArray errorsArray = new JSArray();
        JSObject firstDoc = null;

        synchronized (pendingLaunchDocuments) {
            if (!pendingLaunchDocuments.isEmpty()) {
                firstDoc = pendingLaunchDocuments.get(0);
                for (JSObject doc : pendingLaunchDocuments) {
                    docsArray.put(doc);
                }
                pendingLaunchDocuments.clear();
            }
            for (String err : pendingLaunchErrors) {
                errorsArray.put(err);
            }
            pendingLaunchErrors.clear();
        }

        ret.put("document", firstDoc);
        ret.put("documents", docsArray);
        ret.put("errors", errorsArray);
        call.resolve(ret);
    }

    /**
     * Launches Android Storage Access Framework (SAF) document picker
     * allowing explicit multi-document selection of supported formats.
     */
    @PluginMethod
    public void openDocumentPicker(PluginCall call) {
        String type = call.getString("type");
        if (type == null || type.isEmpty()) {
            type = "all";
        }
        if (!"all".equals(type)
                && !"pdf".equals(type)
                && !"word".equals(type)
                && !"excel".equals(type)
                && !"ppt".equals(type)
                && !"image".equals(type)) {
            call.reject("Unsupported document category: " + type);
            return;
        }

        if ("image".equals(type) && Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            Intent intent = new Intent(MediaStore.ACTION_PICK_IMAGES);
            intent.setType("image/*");
            intent.putExtra(MediaStore.EXTRA_PICK_IMAGES_MAX, MediaStore.getPickImagesMaxLimit());
            intent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
            startActivityForResult(call, intent, "handleDocumentPickerResult");
            return;
        }

        Intent intent = new Intent(Intent.ACTION_OPEN_DOCUMENT);
        intent.addCategory(Intent.CATEGORY_OPENABLE);
        String[] mimes = getPickerMimeTypes(type);
        if (mimes.length == 1) {
            intent.setType(mimes[0]);
        } else {
            intent.setType("*/*");
            intent.putExtra(Intent.EXTRA_MIME_TYPES, mimes);
        }
        intent.putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true);
        intent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_GRANT_PERSISTABLE_URI_PERMISSION);

        startActivityForResult(call, intent, "handleDocumentPickerResult");
    }

    private String[] getPickerMimeTypes(String type) {
        switch (type) {
            case "pdf":
                return new String[] { "application/pdf" };
            case "word":
                return new String[] {
                    "application/msword",
                    "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                };
            case "excel":
                return new String[] {
                    "application/vnd.ms-excel",
                    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                };
            case "ppt":
                return new String[] {
                    "application/vnd.ms-powerpoint",
                    "application/vnd.openxmlformats-officedocument.presentationml.presentation"
                };
            case "image":
                return new String[] { "image/*" };
            case "all":
                return new String[] {
                    "application/pdf",
                    "application/msword",
                    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
                    "application/vnd.ms-excel",
                    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
                    "application/vnd.ms-powerpoint",
                    "application/vnd.openxmlformats-officedocument.presentationml.presentation",
                    "image/jpeg",
                    "image/png",
                    "image/webp",
                    "image/gif"
                };
            default:
                return new String[0];
        }
    }

    @ActivityCallback
    private void handleDocumentPickerResult(PluginCall call, ActivityResult result) {
        if (call == null) return;

        if (result.getResultCode() != Activity.RESULT_OK || result.getData() == null) {
            JSObject ret = new JSObject();
            ret.put("documents", new JSArray());
            ret.put("errors", new JSArray());
            ret.put("cancelled", true);
            call.resolve(ret);
            return;
        }

        Intent data = result.getData();
        Set<Uri> uris = new LinkedHashSet<>();
        if (data.getClipData() != null) {
            uris.addAll(extractUrisFromClipData(data.getClipData()));
        } else if (data.getData() != null) {
            uris.add(data.getData());
        }

        if (uris.isEmpty()) {
            JSObject ret = new JSObject();
            ret.put("documents", new JSArray());
            ret.put("errors", new JSArray());
            ret.put("cancelled", true);
            call.resolve(ret);
            return;
        }

        final Context appContext = getContext().getApplicationContext();
        final int flags = data.getFlags();

        importExecutor.execute(() -> {
            JSArray importedDocuments = new JSArray();
            JSArray errors = new JSArray();

            try {
                for (Uri uri : uris) {
                    takePersistablePermission(appContext, uri, flags);
                    ImportResult res = importUriToInternalStorage(appContext, uri);
                    if (res.document != null) {
                        importedDocuments.put(res.document);
                    } else if (res.error != null) {
                        errors.put(res.error);
                    }
                }

                JSObject ret = new JSObject();
                ret.put("documents", importedDocuments);
                ret.put("errors", errors);
                ret.put("cancelled", false);
                call.resolve(ret);
            } catch (Exception e) {
                Logger.error(TAG, "Error processing picked documents", e);
                call.reject("Failed to import picked documents: " + e.getMessage());
            }
        });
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

        final Context appContext = getContext().getApplicationContext();
        importExecutor.execute(() -> {
            try {
                Uri uri = Uri.parse(uriStr);
                ImportResult res = importUriToInternalStorage(appContext, uri);
                if (res.document != null) {
                    JSObject ret = new JSObject();
                    ret.put("document", res.document);
                    call.resolve(ret);
                } else {
                    call.reject(res.error != null ? res.error : "Could not read or copy document from URI");
                }
            } catch (Exception e) {
                call.reject("Failed to import URI: " + e.getMessage());
            }
        });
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

            if (targetFile.exists() && targetFile.getCanonicalPath().startsWith(internalDocsDir.getCanonicalPath())) {
                boolean deleted = targetFile.delete();
                JSObject ret = new JSObject();
                ret.put("deleted", deleted);
                call.resolve(ret);
            } else {
                JSObject ret = new JSObject();
                ret.put("deleted", true);
                call.resolve(ret);
            }
        } catch (Exception e) {
            call.reject("Failed to delete file: " + e.getMessage());
        }
    }

    /**
     * Called from MainActivity when an ACTION_VIEW, ACTION_SEND, or ACTION_SEND_MULTIPLE intent arrives.
     */
    public static void handleIncomingIntent(Context context, Intent intent, boolean isColdStart) {
        if (intent == null || context == null) return;

        final Context appContext = context.getApplicationContext();
        String action = intent.getAction();
        Set<Uri> uris = new LinkedHashSet<>();

        if (Intent.ACTION_VIEW.equals(action)) {
            if (intent.getData() != null) {
                uris.add(intent.getData());
            }
            uris.addAll(extractUrisFromClipData(intent.getClipData()));
        } else if (Intent.ACTION_SEND.equals(action)) {
            Uri streamUri = getParcelableUriExtra(intent, Intent.EXTRA_STREAM);
            if (streamUri != null) {
                uris.add(streamUri);
            }
            uris.addAll(extractUrisFromClipData(intent.getClipData()));
        } else if (Intent.ACTION_SEND_MULTIPLE.equals(action)) {
            ArrayList<Uri> streamUris = getParcelableUriListExtra(intent, Intent.EXTRA_STREAM);
            if (streamUris != null) {
                for (Uri u : streamUris) {
                    if (u != null) uris.add(u);
                }
            }
            uris.addAll(extractUrisFromClipData(intent.getClipData()));
        }

        if (uris.isEmpty()) return;

        final int flags = intent.getFlags();
        List<JSObject> importedDocs = new ArrayList<>();
        List<String> importErrors = new ArrayList<>();

        for (Uri targetUri : uris) {
            takePersistablePermission(appContext, targetUri, flags);
            ImportResult res = importUriToInternalStorage(appContext, targetUri);
            if (res.document != null) {
                importedDocs.add(res.document);
            } else if (res.error != null) {
                importErrors.add(res.error);
            }
        }

        if (isColdStart || instance == null) {
            synchronized (pendingLaunchDocuments) {
                pendingLaunchDocuments.addAll(importedDocs);
                pendingLaunchErrors.addAll(importErrors);
            }
            Logger.info(TAG, "Cached " + importedDocs.size() + " incoming document(s) for cold launch.");
        } else {
            JSObject payload = new JSObject();
            JSArray docsArray = new JSArray();
            for (JSObject doc : importedDocs) {
                docsArray.put(doc);
            }
            JSArray errArray = new JSArray();
            for (String err : importErrors) {
                errArray.put(err);
            }
            payload.put("documents", docsArray);
            payload.put("errors", errArray);
            instance.notifyListeners(EVENT_INCOMING_DOCUMENTS, payload, true);
            Logger.info(TAG, "Dispatched incomingDocuments event (" + importedDocs.size() + " docs).");
        }
    }

    @SuppressWarnings("deprecation")
    private static Uri getParcelableUriExtra(Intent intent, String key) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            return intent.getParcelableExtra(key, Uri.class);
        }
        return intent.getParcelableExtra(key);
    }

    @SuppressWarnings("deprecation")
    private static ArrayList<Uri> getParcelableUriListExtra(Intent intent, String key) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            return intent.getParcelableArrayListExtra(key, Uri.class);
        }
        return intent.getParcelableArrayListExtra(key);
    }

    private static void takePersistablePermission(Context context, Uri uri, int flags) {
        try {
            int takeFlags = flags & Intent.FLAG_GRANT_READ_URI_PERMISSION;
            if (takeFlags != 0 && uri != null && ContentResolver.SCHEME_CONTENT.equals(uri.getScheme())) {
                context.getContentResolver().takePersistableUriPermission(uri, takeFlags);
            }
        } catch (Exception ignored) {
            // Some providers do not support persistable permissions; stream copy guarantees persistence.
        }
    }

    /**
     * Core stream-based importer.
     * Reads from ContentResolver stream, validates file format/integrity, computes SHA-256 hash,
     * and writes into app-private internal storage while preserving the original filename.
     */
    public static ImportResult importUriToInternalStorage(Context context, Uri uri) {
        if (uri == null) {
            return new ImportResult(null, "Invalid file URI.");
        }

        // Block reading from our own app-private files directory via crafted file:// URIs.
        if (ContentResolver.SCHEME_FILE.equalsIgnoreCase(uri.getScheme()) && uri.getPath() != null) {
            try {
                String canonicalSource = new File(uri.getPath()).getCanonicalPath();
                String canonicalInternal = context.getFilesDir().getCanonicalPath();
                if (canonicalSource.startsWith(canonicalInternal)) {
                    return new ImportResult(null, "Access to internal app storage is restricted.");
                }
            } catch (Exception ignored) {
            }
        }

        ContentResolver resolver = context.getContentResolver();
        String originalName = "Document";
        long sizeBytes = 0;
        String mimeType = null;
        try {
            mimeType = resolver.getType(uri);
        } catch (SecurityException se) {
            return new ImportResult(null, "Permission denied while accessing file.");
        } catch (Exception ignored) {
        }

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
        } catch (SecurityException se) {
            return new ImportResult(null, "Permission denied while reading file details.");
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

        originalName = sanitizeFileName(originalName);

        // Resolve extension from filename or MIME type
        String extension = "";
        int dotIndex = originalName.lastIndexOf('.');
        if (dotIndex > 0 && dotIndex < originalName.length() - 1) {
            extension = originalName.substring(dotIndex).toLowerCase(Locale.US);
        } else if (mimeType != null) {
            String guessedExt = MimeTypeMap.getSingleton().getExtensionFromMimeType(mimeType);
            if (guessedExt != null && !guessedExt.isEmpty()) {
                extension = "." + guessedExt.toLowerCase(Locale.US);
                originalName = originalName + extension;
            }
        }

        String cleanExt = extension.startsWith(".") ? extension.substring(1) : extension;
        if (!isSupportedFormat(cleanExt, mimeType)) {
            return new ImportResult(null, "Unsupported file format: " + originalName);
        }

        // Normalize extension if MIME was supported but extension was missing
        if (cleanExt.isEmpty() && mimeType != null) {
            String fallbackExt = inferExtensionFromMime(mimeType);
            if (!fallbackExt.isEmpty()) {
                cleanExt = fallbackExt;
                extension = "." + fallbackExt;
                originalName = originalName + extension;
            }
        }

        // 2. Prepare app-private internal storage directory
        File internalDocsDir = new File(context.getFilesDir(), "documents");
        if (!internalDocsDir.exists() && !internalDocsDir.mkdirs()) {
            return new ImportResult(null, "Unable to initialize internal document storage.");
        }

        // 3. Resolve non-colliding physical file name safely
        String baseName = originalName;
        if (!extension.isEmpty() && baseName.toLowerCase(Locale.US).endsWith(extension)) {
            baseName = baseName.substring(0, baseName.length() - extension.length());
        }

        File targetFile = new File(internalDocsDir, originalName);
        int duplicateCounter = 1;
        while (targetFile.exists()) {
            String uniqueName = baseName + " (" + duplicateCounter + ")" + extension;
            targetFile = new File(internalDocsDir, uniqueName);
            duplicateCounter++;
        }

        // 4. Stream-copy file into private storage using 16KB buffer + SHA-256 digest
        String contentHash = null;
        try (InputStream in = resolver.openInputStream(uri);
             OutputStream out = new FileOutputStream(targetFile)) {

            if (in == null) {
                if (targetFile.exists()) targetFile.delete();
                return new ImportResult(null, "Cannot open file stream for " + originalName);
            }

            MessageDigest digest = null;
            try {
                digest = MessageDigest.getInstance("SHA-256");
            } catch (Exception ignored) {
            }

            byte[] buffer = new byte[16384];
            int read;
            long copiedTotal = 0;
            while ((read = in.read(buffer)) != -1) {
                out.write(buffer, 0, read);
                if (digest != null) {
                    digest.update(buffer, 0, read);
                }
                copiedTotal += read;
            }
            out.flush();

            if (copiedTotal <= 0) {
                if (targetFile.exists()) targetFile.delete();
                return new ImportResult(null, "File is empty or corrupted: " + originalName);
            }

            sizeBytes = copiedTotal;
            if (digest != null) {
                contentHash = bytesToHex(digest.digest());
            }
        } catch (SecurityException se) {
            if (targetFile.exists()) targetFile.delete();
            return new ImportResult(null, "Permission denied while importing " + originalName);
        } catch (Exception e) {
            Logger.error(TAG, "Stream copying failed for: " + originalName, e);
            if (targetFile.exists()) targetFile.delete();
            return new ImportResult(null, "Could not import file: " + originalName);
        }

        // 5. Validate magic header bytes to detect corrupted/mismatched files
        if (!hasValidFileSignature(targetFile, cleanExt)) {
            if (targetFile.exists()) targetFile.delete();
            return new ImportResult(null, "File appears corrupted or invalid: " + originalName);
        }

        // 6. Categorize document format & metadata
        String type = determineCategoryType(cleanExt, mimeType);
        String formatLabel = cleanExt.isEmpty() ? "DOC" : cleanExt.toUpperCase(Locale.US);

        SimpleDateFormat dateFormat = new SimpleDateFormat("MMM dd, yyyy", Locale.US);
        SimpleDateFormat isoFormat = new SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss'Z'", Locale.US);
        Date now = new Date();

        JSObject doc = new JSObject();
        doc.put("id", "doc_" + System.currentTimeMillis() + "_" + UUID.randomUUID().toString().substring(0, 8));
        doc.put("name", originalName);
        doc.put("originalFileName", originalName);
        doc.put("type", type);
        doc.put("format", formatLabel);
        doc.put("mimeType", mimeType != null ? mimeType : "application/octet-stream");
        doc.put("size", formatFileSize(sizeBytes));
        doc.put("sizeBytes", sizeBytes);
        if (contentHash != null) {
            doc.put("contentHash", contentHash);
        }
        doc.put("date", dateFormat.format(now));
        doc.put("createdAt", isoFormat.format(now));
        doc.put("lastOpenedAt", isoFormat.format(now));
        doc.put("isFavorite", false);
        doc.put("path", targetFile.getAbsolutePath());
        doc.put("uri", Uri.fromFile(targetFile).toString());
        doc.put("isImported", true);

        return new ImportResult(doc, null);
    }

    private static String sanitizeFileName(String rawName) {
        if (rawName == null || rawName.trim().isEmpty()) {
            return "Document";
        }
        // Keep only the terminal segment if a path was provided
        String base = rawName.replace('\\', '/');
        int slash = base.lastIndexOf('/');
        if (slash != -1) {
            base = base.substring(slash + 1);
        }
        base = base.replaceAll("[*?\"<>|:]", "_").trim();
        while (base.startsWith(".")) {
            base = base.substring(1);
        }
        return base.isEmpty() ? "Document" : base;
    }

    private static boolean isSupportedFormat(String cleanExt, String mimeType) {
        if (cleanExt != null && !cleanExt.isEmpty() && SUPPORTED_EXTENSIONS.contains(cleanExt.toLowerCase(Locale.US))) {
            return true;
        }
        if (mimeType != null && !mimeType.isEmpty()) {
            String lower = mimeType.toLowerCase(Locale.US);
            return SUPPORTED_MIMES.contains(lower);
        }
        return false;
    }

    private static String inferExtensionFromMime(String mimeType) {
        String lower = mimeType.toLowerCase(Locale.US);
        if (lower.contains("pdf")) return "pdf";
        if (lower.contains("wordprocessingml")) return "docx";
        if (lower.contains("msword")) return "doc";
        if (lower.contains("spreadsheetml")) return "xlsx";
        if (lower.contains("ms-excel")) return "xls";
        if (lower.contains("presentationml")) return "pptx";
        if (lower.contains("ms-powerpoint")) return "ppt";
        if (lower.contains("png")) return "png";
        if (lower.contains("webp")) return "webp";
        if (lower.contains("gif")) return "gif";
        if (lower.contains("jpeg") || lower.contains("jpg")) return "jpg";
        return "";
    }

    private static boolean hasValidFileSignature(File file, String cleanExt) {
        if (file == null || !file.exists() || file.length() <= 0) {
            return false;
        }
        byte[] header = new byte[1024];
        int bytesRead;
        try (FileInputStream fis = new FileInputStream(file)) {
            bytesRead = fis.read(header);
        } catch (Exception e) {
            return false;
        }
        if (bytesRead <= 0) {
            return false;
        }

        String ext = cleanExt != null ? cleanExt.toLowerCase(Locale.US) : "";
        switch (ext) {
            case "pdf": {
                String headStr = new String(header, 0, bytesRead, StandardCharsets.US_ASCII);
                return headStr.contains("%PDF-");
            }
            case "docx":
            case "xlsx":
            case "pptx": {
                if (bytesRead < 4) return false;
                boolean isZip = header[0] == 0x50 && header[1] == 0x4B; // PK
                boolean isOle2Encrypted = bytesRead >= 8
                        && (header[0] & 0xFF) == 0xD0 && (header[1] & 0xFF) == 0xCF
                        && (header[2] & 0xFF) == 0x11 && (header[3] & 0xFF) == 0xE0;
                return isZip || isOle2Encrypted;
            }
            case "png": {
                return bytesRead >= 8
                        && (header[0] & 0xFF) == 0x89 && header[1] == 0x50
                        && header[2] == 0x4E && header[3] == 0x47;
            }
            case "jpg":
            case "jpeg": {
                return bytesRead >= 3
                        && (header[0] & 0xFF) == 0xFF
                        && (header[1] & 0xFF) == 0xD8
                        && (header[2] & 0xFF) == 0xFF;
            }
            case "webp": {
                return bytesRead >= 12
                        && header[0] == 'R' && header[1] == 'I' && header[2] == 'F' && header[3] == 'F'
                        && header[8] == 'W' && header[9] == 'E' && header[10] == 'B' && header[11] == 'P';
            }
            case "gif": {
                if (bytesRead < 6) return false;
                String sig = new String(header, 0, 6, StandardCharsets.US_ASCII);
                return "GIF87a".equals(sig) || "GIF89a".equals(sig);
            }
            default:
                // Legacy doc/xls/ppt can be OLE2, RTF, XML, or HTML; non-zero check already passed.
                return true;
        }
    }

    private static String bytesToHex(byte[] bytes) {
        StringBuilder sb = new StringBuilder(bytes.length * 2);
        for (byte b : bytes) {
            sb.append(Character.forDigit((b >> 4) & 0xF, 16));
            sb.append(Character.forDigit(b & 0xF, 16));
        }
        return sb.toString();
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
        if ("jpg".equals(ext) || "jpeg".equals(ext) || "png".equals(ext) || "webp".equals(ext) || "gif".equals(ext)
                || (mimeType != null && mimeType.startsWith("image/"))) {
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
