package com.otpsystem.worker

import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.os.Build
import android.telephony.SmsManager
import org.json.JSONArray
import org.json.JSONObject
import java.net.HttpURLConnection
import java.net.URL
import java.util.concurrent.Executors
import java.util.concurrent.ScheduledExecutorService
import java.util.concurrent.TimeUnit
import java.util.concurrent.atomic.AtomicBoolean
import java.util.concurrent.atomic.AtomicInteger

/**
 * Native Kotlin SIM SMS Engine running independently of Node.js inside WorkerForegroundService.
 * Polls /api/mobile/sms-jobs, enforces anti-ban pacing & per-SIM daily caps,
 * supports Dual-SIM selection (AUTO / SIM1 / SIM2), and reports real carrier delivery receipts.
 */
class SmsEngine(private val context: Context) {

    private var executor: ScheduledExecutorService? = null
    private val running = AtomicBoolean(false)
    private val rotateIndex = AtomicInteger(0)
    private var tickCount = 0
    private var lastSendTimeMs = 0L

    fun start() {
        if (!running.compareAndSet(false, true)) return
        executor = Executors.newSingleThreadScheduledExecutor().apply {
            scheduleWithFixedDelay({
                if (!running.get()) return@scheduleWithFixedDelay
                try {
                    tick()
                } catch (_: Exception) {}
            }, 2, 3, TimeUnit.SECONDS)
        }
    }

    fun stop() {
        running.set(false)
        executor?.shutdownNow()
        executor = null
    }

    private fun tick() {
        val cfg = WorkerConfig.load(context)
        if (!cfg.shouldRun || !cfg.isLoggedIn() || !cfg.smsEnabled) return
        if (!SimInventory.hasSendSmsPermission(context)) return

        tickCount += 1
        // Send SIM heartbeat on first tick and every ~30s (10 ticks)
        if (tickCount == 1 || tickCount % 10 == 0) {
            sendHeartbeat(cfg)
        }

        // Respect daily cap before polling new SMS jobs
        val todayCount = WorkerConfig.getSmsSentToday(context)
        if (todayCount >= cfg.smsDailyLimit) return

        pollAndDispatchJobs(cfg)
    }

    private fun sendHeartbeat(cfg: WorkerConfigData) {
        var conn: HttpURLConnection? = null
        try {
            val sims = SimInventory.listActiveSims(context)
            val simsArr = JSONArray()
            for (s in sims) {
                val simEnabled = when (cfg.smsSimMode.uppercase()) {
                    "SIM1" -> s.simSlot == 0
                    "SIM2" -> s.simSlot == 1
                    else -> true
                }
                simsArr.put(JSONObject().apply {
                    put("simSlot", s.simSlot)
                    put("subscriptionId", s.subscriptionId)
                    put("carrierName", s.carrierName)
                    put("enabled", simEnabled)
                })
            }
            val payload = JSONObject().apply {
                put("nodeId", cfg.nodeId)
                put("nodeName", cfg.deviceName)
                put("enabled", cfg.smsEnabled)
                put("dailyLimit", cfg.smsDailyLimit)
                put("sentToday", WorkerConfig.getSmsSentToday(context))
                put("sims", simsArr)
            }
            val baseUrl = cfg.updateServerUrl.trimEnd('/')
            conn = (URL("$baseUrl/api/mobile/sms-heartbeat").openConnection() as HttpURLConnection).apply {
                requestMethod = "POST"
                doOutput = true
                connectTimeout = 8000
                readTimeout = 10000
                setRequestProperty("Content-Type", "application/json")
                setRequestProperty("Authorization", "Bearer ${cfg.mobileToken}")
            }
            conn.outputStream.use { it.write(payload.toString().toByteArray(Charsets.UTF_8)) }
            conn.responseCode
        } catch (_: Exception) {
        } finally {
            conn?.disconnect()
        }
    }

    private fun pollAndDispatchJobs(cfg: WorkerConfigData) {
        var conn: HttpURLConnection? = null
        try {
            val baseUrl = cfg.updateServerUrl.trimEnd('/')
            val payload = JSONObject().apply {
                put("action", "poll")
                put("nodeId", cfg.nodeId)
            }
            conn = (URL("$baseUrl/api/mobile/sms-jobs").openConnection() as HttpURLConnection).apply {
                requestMethod = "POST"
                doOutput = true
                connectTimeout = 8000
                readTimeout = 10000
                setRequestProperty("Content-Type", "application/json")
                setRequestProperty("Authorization", "Bearer ${cfg.mobileToken}")
            }
            conn.outputStream.use { it.write(payload.toString().toByteArray(Charsets.UTF_8)) }
            if (conn.responseCode != 200) return
            val body = conn.inputStream.bufferedReader().use { it.readText() }
            val json = JSONObject(body)
            val jobs = json.optJSONArray("jobs") ?: return
            if (jobs.length() == 0) return

            for (i in 0 until jobs.length()) {
                val job = jobs.optJSONObject(i) ?: continue
                val jobId = job.optString("id", "").trim()
                val phone = job.optString("phone", "").trim()
                val message = job.optString("message", "").trim()
                if (jobId.isBlank() || phone.isBlank() || message.isBlank()) continue

                // Anti-ban pacing: minimum 3.5s between SMS sends
                val elapsed = System.currentTimeMillis() - lastSendTimeMs
                if (elapsed in 0..3499) {
                    try { Thread.sleep(3500 - elapsed) } catch (_: InterruptedException) { return }
                }

                sendViaSim(cfg, jobId, phone, message)
                lastSendTimeMs = System.currentTimeMillis()
            }
        } catch (_: Exception) {
        } finally {
            conn?.disconnect()
        }
    }

    private fun pickSim(cfg: WorkerConfigData): SimSlotInfo {
        val sims = SimInventory.listActiveSims(context)
        if (sims.size <= 1) return sims.firstOrNull() ?: SimSlotInfo(0, -1, "Default SIM")
        return when (cfg.smsSimMode.uppercase()) {
            "SIM1" -> sims.firstOrNull { it.simSlot == 0 } ?: sims.first()
            "SIM2" -> sims.firstOrNull { it.simSlot == 1 } ?: sims.last()
            else -> sims[rotateIndex.getAndIncrement() % sims.size]
        }
    }

    private fun resolveSmsManager(subscriptionId: Int): SmsManager {
        val effectiveSubId = if (subscriptionId > 0) {
            subscriptionId
        } else if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N) {
            android.telephony.SubscriptionManager.getDefaultSmsSubscriptionId()
        } else {
            -1
        }
        return if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            val base = context.getSystemService(SmsManager::class.java)
            if (effectiveSubId > 0) base.createForSubscriptionId(effectiveSubId) else base
        } else {
            @Suppress("DEPRECATION")
            if (effectiveSubId > 0) SmsManager.getSmsManagerForSubscriptionId(effectiveSubId)
            else SmsManager.getDefault()
        }
    }

    private fun sendViaSim(cfg: WorkerConfigData, jobId: String, rawPhone: String, text: String) {
        val sim = pickSim(cfg)
        val destination = if (rawPhone.startsWith("+")) rawPhone else "+$rawPhone"
        try {
            val smsManager = resolveSmsManager(sim.subscriptionId)
            val reqCodeBase = (jobId.hashCode() and 0x7fffffff) % 50000 + 10000
            val piFlags = PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE

            val sentIntent = Intent(context, SmsStatusReceiver::class.java).apply {
                action = SmsStatusReceiver.ACTION_SMS_SENT
                putExtra(SmsStatusReceiver.EXTRA_JOB_ID, jobId)
                putExtra(SmsStatusReceiver.EXTRA_SIM_SLOT, sim.simSlot)
            }
            val deliveredIntent = Intent(context, SmsStatusReceiver::class.java).apply {
                action = SmsStatusReceiver.ACTION_SMS_DELIVERED
                putExtra(SmsStatusReceiver.EXTRA_JOB_ID, jobId)
                putExtra(SmsStatusReceiver.EXTRA_SIM_SLOT, sim.simSlot)
            }
            val sentPi = PendingIntent.getBroadcast(context, reqCodeBase, sentIntent, piFlags)
            val deliveredPi = PendingIntent.getBroadcast(context, reqCodeBase + 1, deliveredIntent, piFlags)

            val parts = smsManager.divideMessage(text)
            if (parts.size > 1) {
                val sentList = ArrayList<PendingIntent>(parts.size)
                val delList = ArrayList<PendingIntent>(parts.size)
                for (i in parts.indices) {
                    sentList.add(if (i == parts.lastIndex) sentPi else PendingIntent.getBroadcast(context, reqCodeBase + 2 + i, Intent(), piFlags))
                    delList.add(if (i == parts.lastIndex) deliveredPi else PendingIntent.getBroadcast(context, reqCodeBase + 20 + i, Intent(), piFlags))
                }
                smsManager.sendMultipartTextMessage(destination, null, parts, sentList, delList)
            } else {
                smsManager.sendTextMessage(destination, null, text, sentPi, deliveredPi)
            }

            WorkerConfig.incrementSmsSentToday(context)
            WorkerConfig.logFile(context).appendText("[SMS] Dispatched OTP via ${sim.carrierName} (SIM ${sim.simSlot + 1}) -> $destination\n")
        } catch (e: Exception) {
            reportImmediateFailure(cfg, jobId, sim.simSlot, "SIM_EXCEPTION", e.message ?: "Failed to invoke SmsManager")
            try {
                WorkerConfig.logFile(context).appendText("[SMS] Send failed: ${e.message}\n")
            } catch (_: Exception) {}
        }
    }

    private fun reportImmediateFailure(
        cfg: WorkerConfigData,
        jobId: String,
        simSlot: Int,
        errCode: String,
        errMsg: String
    ) {
        var conn: HttpURLConnection? = null
        try {
            val baseUrl = cfg.updateServerUrl.trimEnd('/')
            val payload = JSONObject().apply {
                put("action", "failed")
                put("jobId", jobId)
                put("nodeId", cfg.nodeId)
                put("simSlot", simSlot)
                put("errorCode", errCode)
                put("errorMessage", errMsg)
            }
            conn = (URL("$baseUrl/api/mobile/sms-jobs").openConnection() as HttpURLConnection).apply {
                requestMethod = "POST"
                doOutput = true
                connectTimeout = 8000
                readTimeout = 10000
                setRequestProperty("Content-Type", "application/json")
                setRequestProperty("Authorization", "Bearer ${cfg.mobileToken}")
            }
            conn.outputStream.use { it.write(payload.toString().toByteArray(Charsets.UTF_8)) }
            conn.responseCode
        } catch (_: Exception) {
        } finally {
            conn?.disconnect()
        }
    }
}
