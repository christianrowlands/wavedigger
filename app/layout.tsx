import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Script from "next/script";
import { ToastProvider } from "@/components/toast-provider";
import { AnalyticsProvider } from "@/components/analytics-provider";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    template: '%s | WaveDigger - WiFi & Cell Tower Locator',
    default: 'WaveDigger - WiFi & Cell Tower Locator',
  },
  description: 'Find the physical location of WiFi access points and LTE/5G NR cell towers. Locate networks using BSSID (MAC address) or cell tower IDs (MCC, MNC, TAC, Cell ID or NCI). View EARFCN, PCI, and NR-ARFCN for tower analysis. Free network mapping tool using Apple location services.',
  keywords: [
    'BSSID lookup',
    'WiFi location finder',
    'cell tower locator',
    'LTE tower location',
    '5G NR tower location',
    'NCI lookup',
    'gNB locator',
    'MAC address locator',
    'MCC MNC lookup',
    'TAC Cell ID finder',
    'cellular network mapping',
    'wireless network mapping',
    'access point location',
    'WiFi geolocation',
    'cell tower tracking',
    'BSSID to location',
    'WiFi map',
    'network discovery tool',
    'wireless hotspot finder',
    'mobile network locator',
    'base station finder',
    'network location services',
    'EARFCN lookup',
    'PCI cell tower',
    'LTE frequency',
    'Physical Cell ID',
    'E-UTRA frequency channel',
    'NR-ARFCN',
    '5G cell identity',
    'gNodeB locator'
  ],
  authors: [{ name: 'Caskfive', url: 'https://caskfive.com' }],
  creator: 'Caskfive',
  publisher: 'Caskfive',
  formatDetection: {
    email: false,
    address: false,
    telephone: false,
  },
  metadataBase: new URL('https://wavedigger.networksurvey.app'),
  // Bing Webmaster Tools ownership (same account as caskfive.com and networksurvey.app).
  verification: {
    other: { 'msvalidate.01': '94CC632D8FF7B603812EBDB2D9EC88A8' },
  },
  alternates: {
    canonical: '/',
  },
  openGraph: {
    title: 'WaveDigger - WiFi & Cell Tower Locator',
    description: 'Locate WiFi access points by BSSID and LTE or 5G NR cell towers by network IDs. Map wireless and cellular networks using Apple location services.',
    url: 'https://wavedigger.networksurvey.app',
    siteName: 'WaveDigger',
    images: [
      {
        url: '/og-image.png',
        width: 1200,
        height: 630,
        alt: 'WaveDigger - WiFi & Cell Tower Locator',
      }
    ],
    locale: 'en_US',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'WaveDigger - WiFi & Cell Tower Locator',
    description: 'Find WiFi access points and LTE/5G NR cell tower locations. Free network mapping tool.',
    images: ['/twitter-image.png'],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  manifest: '/manifest.json',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'WaveDigger',
  },
  icons: {
    // app/favicon.ico is linked automatically with a content hash.
    icon: [
      { url: '/icon-16.png?v=3', sizes: '16x16', type: 'image/png' },
      { url: '/icon-32.png?v=3', sizes: '32x32', type: 'image/png' },
    ],
    apple: [
      { url: '/apple-icon.png?v=3', sizes: '180x180' },
    ],
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#ffffff' },
    { media: '(prefers-color-scheme: dark)', color: '#000000' }
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const structuredData = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebApplication",
        "@id": "https://wavedigger.networksurvey.app/#webapp",
        "name": "WaveDigger",
        "description": "WiFi and cell tower location finder. Discover the physical location of wireless access points using BSSID (MAC addresses) and LTE or 5G NR cell towers using network IDs (MCC, MNC, TAC, Cell ID or NCI). View EARFCN, PCI, and NR-ARFCN values for tower analysis.",
        "url": "https://wavedigger.networksurvey.app",
        "applicationCategory": "UtilitiesApplication",
        "operatingSystem": "Web",
        "browserRequirements": "Requires JavaScript. Works on modern browsers.",
        "offers": {
          "@type": "Offer",
          "price": "0",
          "priceCurrency": "USD"
        },
        "author": { "@id": "https://caskfive.com/#organization" },
        "publisher": { "@id": "https://caskfive.com/#organization" },
        "sameAs": [
          "https://github.com/christianrowlands/wavedigger",
          "https://www.wikidata.org/wiki/Q141858755"
        ],
        "featureList": [
          "BSSID to location lookup",
          "Multiple BSSID search",
          "LTE cell tower location finder",
          "5G NR cell tower location finder",
          "Location-based WiFi discovery",
          "Include surrounding access points",
          "Interactive map visualization",
          "Search history tracking",
          "Share location URLs"
        ]
      },
      {
        // Caskfive makes WaveDigger; caskfive.com carries the full record under this @id.
        "@type": "Organization",
        "@id": "https://caskfive.com/#organization",
        "name": "Caskfive",
        "url": "https://caskfive.com"
      },
      {
        "@type": "WebSite",
        "@id": "https://wavedigger.networksurvey.app/#website",
        "url": "https://wavedigger.networksurvey.app",
        "name": "WaveDigger",
        "description": "WiFi and cell tower location finder and network mapping tool",
        "publisher": {
          "@id": "https://caskfive.com/#organization"
        },
        "potentialAction": {
          "@type": "SearchAction",
          "target": {
            "@type": "EntryPoint",
            "urlTemplate": "https://wavedigger.networksurvey.app/?bssid={search_term_string}"
          },
          "query-input": "required name=search_term_string"
        }
      }
    ]
  };

  return (
    <html lang="en">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        <Script
          id="structured-data"
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(structuredData),
          }}
          strategy="beforeInteractive"
        />
        <ToastProvider>
          <AnalyticsProvider>
            {children}
          </AnalyticsProvider>
        </ToastProvider>
      </body>
    </html>
  );
}
