# ============================================================================
# R8 / ProGuard Anti-Reverse-Engineering & Shrinking Rules (OTP Worker)
# ============================================================================
-repackageclasses 'o'
-allowaccessmodification
-optimizationpasses 3
-dontwarn kotlin.**
-dontwarn kotlinx.**

# Strip all verbose/debug Android Log calls in release builds
-assumenosideeffects class android.util.Log {
    public static *** v(...);
    public static *** d(...);
    public static *** i(...);
}

# Keep JNI native bridge method signatures intact for libnode_bridge.so
-keep class com.otpsystem.worker.NodeBridge {
    public static native <methods>;
}

# Keep Android Manifest-registered components & WorkManager Worker constructors
-keep public class com.otpsystem.worker.MainActivity
-keep public class com.otpsystem.worker.WorkerForegroundService
-keep public class com.otpsystem.worker.WorkerWatchdogJobService
-keep public class com.otpsystem.worker.WorkerTileService
-keep public class com.otpsystem.worker.BootReceiver
-keep public class com.otpsystem.worker.WorkerRestartReceiver
-keep public class com.otpsystem.worker.NotificationDeleteReceiver
-keep public class com.otpsystem.worker.SmsStatusReceiver
-keep public class com.otpsystem.worker.WorkerWatchdogWorker {
    public <init>(android.content.Context, androidx.work.WorkerParameters);
}
