package com.otpsystem.worker

import android.Manifest
import android.annotation.SuppressLint
import android.content.Context
import android.content.pm.PackageManager
import android.os.Build
import android.telephony.SubscriptionManager
import androidx.core.content.ContextCompat

data class SimSlotInfo(
    val simSlot: Int,
    val subscriptionId: Int,
    val carrierName: String
)

object SimInventory {

    fun hasSendSmsPermission(context: Context): Boolean {
        return ContextCompat.checkSelfPermission(
            context,
            Manifest.permission.SEND_SMS
        ) == PackageManager.PERMISSION_GRANTED
    }

    fun hasPhoneStatePermission(context: Context): Boolean {
        return ContextCompat.checkSelfPermission(
            context,
            Manifest.permission.READ_PHONE_STATE
        ) == PackageManager.PERMISSION_GRANTED
    }

    @SuppressLint("MissingPermission")
    fun listActiveSims(context: Context): List<SimSlotInfo> {
        if (!hasPhoneStatePermission(context)) {
            return listOf(SimSlotInfo(simSlot = 0, subscriptionId = -1, carrierName = "Default SIM"))
        }
        return try {
            val sm = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.LOLLIPOP_MR1) {
                context.getSystemService(Context.TELEPHONY_SUBSCRIPTION_SERVICE) as? SubscriptionManager
            } else null

            val list = sm?.activeSubscriptionInfoList.orEmpty()
            if (list.isEmpty()) {
                listOf(SimSlotInfo(simSlot = 0, subscriptionId = -1, carrierName = "Default SIM"))
            } else {
                list.sortedBy { it.simSlotIndex }.map { info ->
                    val carrier = info.carrierName?.toString()?.trim()
                        ?.ifBlank { info.displayName?.toString()?.trim() }
                        ?.ifBlank { "SIM ${info.simSlotIndex + 1}" }
                        ?: "SIM ${info.simSlotIndex + 1}"
                    SimSlotInfo(
                        simSlot = info.simSlotIndex.coerceAtLeast(0),
                        subscriptionId = info.subscriptionId,
                        carrierName = carrier
                    )
                }
            }
        } catch (_: Exception) {
            listOf(SimSlotInfo(simSlot = 0, subscriptionId = -1, carrierName = "Default SIM"))
        }
    }
}
