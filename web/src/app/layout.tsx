import type { Metadata, Viewport } from 'next';
import { DashboardShell } from '@/components/DashboardShell';
import { DashboardProvider } from '@/context/DashboardContext';
import './globals.css';

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://whatsapp-otp--system.vercel.app').replace(/\/+$/, '');
const ADSENSE_CLIENT_ID = (process.env.NEXT_PUBLIC_ADSENSE_CLIENT_ID || '').trim();

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#ffffff' },
    { media: '(prefers-color-scheme: dark)', color: '#020617' },
  ],
  width: 'device-width',
  initialScale: 1,
};

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: 'OTP Verification Gateway — WhatsApp & SMS OTP API by ShopVerseWeb',
    template: '%s | OTP Verification Gateway',
  },
  description:
    'Enterprise multi-tenant WhatsApp OTP and Masked SMS OTP delivery, verification, and developer API gateway with 24/7 Android server failover, SHA-256 security, and drop-in SDKs.',
  keywords: [
    'WhatsApp OTP API',
    'SMS OTP Gateway',
    'OTP Verification Service',
    'Two-Factor Authentication API',
    '2FA Gateway',
    'Pakistan Masking SMS OTP',
    'Android OTP Server',
    'ShopVerseWeb',
  ],
  authors: [{ name: 'ShopVerseWeb', url: 'https://github.com/shopverseweb' }],
  creator: 'ShopVerseWeb',
  publisher: 'ShopVerseWeb',
  applicationName: 'OTP Verification Gateway',
  category: 'Developer Tools',
  alternates: {
    canonical: '/',
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-image-preview': 'large',
      'max-snippet': -1,
      'max-video-preview': -1,
    },
  },
  openGraph: {
    type: 'website',
    locale: 'en_US',
    url: SITE_URL,
    siteName: 'OTP Verification Gateway — ShopVerseWeb',
    title: 'OTP Verification Gateway — WhatsApp & SMS OTP API',
    description:
      'Multi-tenant WhatsApp & Masked SMS OTP delivery, SHA-256 verification, 24/7 Android gateway, and zero-dependency SDKs for JS, Python, PHP & Flutter.',
    images: [
      {
        url: '/favicon.png',
        width: 192,
        height: 192,
        alt: 'OTP Verification Gateway by ShopVerseWeb',
      },
    ],
  },
  twitter: {
    card: 'summary',
    title: 'OTP Verification Gateway — WhatsApp & SMS OTP API',
    description:
      'Multi-tenant WhatsApp & Masked SMS OTP delivery and verification API gateway developed by ShopVerseWeb.',
    images: ['/favicon.png'],
  },
  icons: {
    icon: [
      { url: '/icon.svg', type: 'image/svg+xml' },
      { url: '/favicon.png', type: 'image/png', sizes: '192x192' },
      { url: '/favicon.ico', sizes: '32x32' },
    ],
    shortcut: '/favicon.ico',
    apple: '/favicon.png',
  },
  verification: {
    google: 'google4b5052ef98e8f7e2',
  },
};

const jsonLd = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: 'OTP Verification Gateway',
  applicationCategory: 'DeveloperApplication',
  operatingSystem: 'Web, Android',
  url: SITE_URL,
  description:
    'Multi-tenant WhatsApp OTP and Masked SMS OTP delivery and verification API gateway developed by ShopVerseWeb.',
  offers: {
    '@type': 'Offer',
    price: '0',
    priceCurrency: 'USD',
  },
  author: {
    '@type': 'Organization',
    name: 'ShopVerseWeb',
    url: 'https://github.com/shopverseweb',
  },
};

const themeInitScript = `
(function () {
  try {
    var stored = localStorage.getItem('otp-theme');
    var theme = stored === 'dark' || stored === 'light'
      ? stored
      : (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    document.documentElement.style.colorScheme = theme;
  } catch (e) {}
})();
`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
        {ADSENSE_CLIENT_ID && ADSENSE_CLIENT_ID.startsWith('ca-pub-') && (
          <>
            <meta name="google-adsense-account" content={ADSENSE_CLIENT_ID} />
            <script
              async
              src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(ADSENSE_CLIENT_ID)}`}
              crossOrigin="anonymous"
            />
          </>
        )}
      </head>
      <body
        suppressHydrationWarning
        className="min-h-screen bg-slate-50 text-slate-900 antialiased dark:bg-slate-950 dark:text-slate-100"
      >
        <DashboardProvider>
          <DashboardShell>{children}</DashboardShell>
        </DashboardProvider>
      </body>
    </html>
  );
}
