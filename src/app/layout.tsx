import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const viewport: Viewport = {
  themeColor: '#3b82f6',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
};

import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export async function generateMetadata(): Promise<Metadata> {
  let faviconUrl = "/favicon.ico";
  try {
    const setting = await prisma.setting.findUnique({ where: { key: 'INFO_TIKET' } });
    if (setting?.value) {
      const parsed = JSON.parse(setting.value);
      if (parsed.faviconUrl) {
        faviconUrl = parsed.faviconUrl;
      }
    }
  } catch (e) {}

  return {
    title: "Ragunan Zoo Map - Peta Offline",
    description: "Peta Interaktif dan Pintar Taman Margasatwa Ragunan. Mendukung mode offline, rute jalan kaki, dan lokasi hewan real-time.",
    manifest: "/manifest.json",
    icons: {
      icon: faviconUrl,
      apple: "/icon-192.png",
    },
    appleWebApp: {
      capable: true,
      statusBarStyle: "black-translucent",
      title: "Ragunan Map",
    },
    openGraph: {
      title: "Ragunan Zoo Map - Peta Cerdas",
      description: "Peta Interaktif Taman Margasatwa Ragunan dengan fitur Offline dan GPS Real-time.",
      url: "https://yaninfo.tail14acf1.ts.net:8443",
      siteName: "Ragunan Zoo Map",
      type: "website",
    },
  };
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        {children}
        
        {/* Register Service Worker for PWA */}
        <script
          dangerouslySetInnerHTML={{
            __html: `
              if ('serviceWorker' in navigator) {
                window.addEventListener('load', function() {
                  navigator.serviceWorker.register('/sw.js').then(
                    function(registration) {
                      console.log('ServiceWorker registration successful');
                    },
                    function(err) {
                      console.log('ServiceWorker registration failed: ', err);
                    }
                  );
                });
              }
            `,
          }}
        />
      </body>
    </html>
  );
}
