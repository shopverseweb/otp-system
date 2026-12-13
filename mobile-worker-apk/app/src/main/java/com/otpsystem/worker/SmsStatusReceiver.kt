package com.otpsystem.worker

import android.app.Activity
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.telephony.SmsManager
import org.json.JSONObject
import java.net.HttpURLConnection
import java.net.URL

/**
 * Receives Android SmsManager SENT & DELIVERED PendingIntent broadcasts
 * and reports carrier delivery status back to /api/mobile/sms-jobs.
 */
class SmsStatusReceiver : BroadcastReceiver() {

    companion object {
        const val ACTION_SMS_SENT = "com.otpsystem.worker.SMS_SENT"
        const val ACTION_SMS_DELIVERED = "com.otpsystem.worker.SMS_DELIVERED"
        const val EXTRA_JOB_ID = "sms_job_id"
        const val EXTRA_SIM_SLOT = "sms_sim_slot"
    }

    override fun onReceive(context: Context, intent: Intent?) {
        val action = intent?.action ?: return
        val jobId = intent.getStringExtra(EXTRA_JOB_ID)?.trim().orEmpty()
        if (jobId.isBlank()) return
        val simSlot = intent.getIntExtra(EXTRA_SIM_SLOT, 0)
        val rc = resultCode

        val pending = goAsync()
        Thread {
            try {
                val cfg = WorkerConfig.load(context)
                if (!cfg.isLoggedIn()) return@Thread

                when (action) {
                    ACTION_SMS_SENT -> {
                        if (rc == Activity.RESULT_OK) {
                            reportStatus(cfg, jobId, "sent", simSlot, null, null)
                        } else {
                            val (errCode, errMsg) = mapSmsError(rc)
                            reportStatus(cfg, jobId, "failed", simSlot, errCode, errMsg)
                        }
                    }
                    ACTION_SMS_DELIVERED -> {
                        if (rc == Activity.RESULT_OK) {
                            reportStatus(cfg, jobId, "delivered", simSlot, null, null)
                        }
                    }
                }
            } catch (_: Exception) {
            } finally {
                pending.finish()
            }
        }.start()
    }

    private fun mapSmsError(code: Int): Pair<String, String> = when (code) {
        SmsManager.RESULT_ERROR_NO_SERVICE -> "NO_SERVICE" to "SIM has no cellular service."
        SmsManager.RESULT_ERROR_RADIO_OFF -> "RADIO_OFF" to "Phone cellular radio / airplane mode is off."
        SmsManager.RESULT_ERROR_NULL_PDU -> "NULL_PDU" to "SMS PDU encoding failed."
        SmsManager.RESULT_ERROR_GENERIC_FAILURE -> "GENERIC_FAILURE" to "Carrier rejected SMS — check SMS balance/bundle on this SIM or switch SIM 1/SIM 2."
        32 -> "NO_DEFAULT_SMS_APP" to "No default SMS app set on phone. Open Phone Settings → Default Apps → SMS app and select Messages."
        124 -> "CARRIER_REJECTED" to "Carrier modem rejected SMS (code 124) — check SMS balance/package on selected SIM or switch SIM 1 / SIM 2 in app Settings."
        else -> "SMS_ERROR_$code" to "Carrier SMS error code $code (check SIM balance/package or signal)."
    }

    private fun reportStatus(
        cfg: WorkerConfigData,
        jobId: String,
        action: String,
        simSlot: Int,
        errorCode: String?,
        errorMessage: String?
    ) {
        var conn: HttpURLConnection? = null
        try {
            val baseUrl = cfg.updateServerUrl.trimEnd('/')
            val payload = JSONObject().apply {
                put("action", action)
                put("jobId", jobId)
                put("nodeId", cfg.nodeId)
                put("simSlot", simSlot)
                if (errorCode != null) put("errorCode", errorCode)
                if (errorMessage != null) put("errorMessage", errorMessage)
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
        } finally {
            conn?.disconnect()
        }
    }
}
