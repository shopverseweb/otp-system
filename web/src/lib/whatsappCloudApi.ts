/**
 * Official Meta WhatsApp Business Cloud API Adapter (Graph API v21.0).
 * Uses sanctioned Meta Cloud API credentials:
 *  - WHATSAPP_CLOUD_ACCESS_TOKEN
 *  - WHATSAPP_CLOUD_PHONE_NUMBER_ID
 *  - WHATSAPP_CLOUD_TEMPLATE_NAME (optional, recommended for Meta Authentication templates)
 *  - WHATSAPP_CLOUD_TEMPLATE_LANG (optional, default: en_US)
 */

export function isOfficialWhatsAppCloudConfigured(): boolean {
  return Boolean(
    process.env.WHATSAPP_CLOUD_ACCESS_TOKEN?.trim() &&
      process.env.WHATSAPP_CLOUD_PHONE_NUMBER_ID?.trim()
  );
}

export async function sendViaOfficialWhatsAppCloudApi(input: {
  phone: string;
  message: string;
  otpCode?: string;
}): Promise<{ ok: boolean; status: number; messageId?: string; error?: string }> {
  const token = process.env.WHATSAPP_CLOUD_ACCESS_TOKEN?.trim();
  const phoneNumberId = process.env.WHATSAPP_CLOUD_PHONE_NUMBER_ID?.trim();
  const templateName = process.env.WHATSAPP_CLOUD_TEMPLATE_NAME?.trim();
  const templateLang = process.env.WHATSAPP_CLOUD_TEMPLATE_LANG?.trim() || 'en_US';

  if (!token || !phoneNumberId) {
    return {
      ok: false,
      status: 503,
      error: 'Official WhatsApp Business Cloud API credentials are not configured.',
    };
  }

  const to = input.phone.replace(/\D/g, '');
  const extractedOtp = input.otpCode || input.message.match(/\b(\d{4,8})\b/)?.[1];

  const payload =
    templateName && extractedOtp
      ? {
          messaging_product: 'whatsapp',
          recipient_type: 'individual',
          to,
          type: 'template',
          template: {
            name: templateName,
            language: { code: templateLang },
            components: [
              {
                type: 'body',
                parameters: [{ type: 'text', text: extractedOtp }],
              },
              {
                type: 'button',
                sub_type: 'url',
                index: '0',
                parameters: [{ type: 'text', text: extractedOtp }],
              },
            ],
          },
        }
      : {
          messaging_product: 'whatsapp',
          recipient_type: 'individual',
          to,
          type: 'text',
          text: { preview_url: false, body: input.message },
        };

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);

  try {
    const res = await fetch(
      `https://graph.facebook.com/v21.0/${encodeURIComponent(phoneNumberId)}/messages`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
        signal: controller.signal,
      }
    );

    const data = (await res.json().catch(() => ({}))) as {
      messages?: Array<{ id?: string }>;
      error?: { message?: string };
    };

    if (!res.ok) {
      return {
        ok: false,
        status: res.status,
        error: data?.error?.message || `Meta Cloud API returned HTTP ${res.status}`,
      };
    }

    return {
      ok: true,
      status: 200,
      messageId: data?.messages?.[0]?.id,
    };
  } catch (err) {
    return {
      ok: false,
      status: 503,
      error: err instanceof Error ? err.message : 'Unable to reach Meta WhatsApp Cloud API.',
    };
  } finally {
    clearTimeout(timer);
  }
}
