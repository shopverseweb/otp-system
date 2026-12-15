import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'WhatsApp & SMS OTP Verification Gateway',
    short_name: 'OTP Gateway',
    description:
      'Multi-tenant WhatsApp & Masked SMS OTP delivery, verification, and 24/7 developer API gateway by ShopVerseWeb.',
    start_url: '/',
    display: 'standalone',
    background_color: '#020617',
    theme_color: '#059669',
    icons: [
      {
        src: '/icon.svg',
        sizes: 'any',
        type: 'image/svg+xml',
      },
      {
        src: '/favicon.png',
        sizes: '192x192',
        type: 'image/png',
      },
    ],
  };
}
