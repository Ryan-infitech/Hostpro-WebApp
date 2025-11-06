import "./globals.css";
import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { AuthProvider } from "@/contexts/AuthContext";
import { GoogleOAuthProviderWrapper } from "@/components/providers/GoogleOAuthProviderWrapper";
import { SWRProvider } from "@/lib/swr-config";
import { WebSocketProvider } from "@/contexts/WebSocketContext";
import { NotificationProvider } from "@/contexts/NotificationContext";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: {
    default: "HostPro - Platform #1 MC, EO & Public Speaking Padang",
    template: "%s | HostPro - Platform MC & EO Terdepan Sumatera Barat",
  },
  description:
    "🎤 Platform digital PERTAMA & TERPOPULER dari UNP Padang untuk jasa Master of Ceremony (MC), Event Organizer (EO), dan kelas public speaking profesional. Marketplace MC & EO terlengkap di Sumatera Barat dengan talent terverifikasi dan berpengalaman. Tingkatkan skill hosting, event management, dan komunikasi bersama UKKPK UNP - prototype platform yang akan menjadi rujukan industri entertainment Sumbar.",
  authors: [{ name: "HostPro", url: "https://hostpro.id" }],
  creator: "Hostpro UNP",
  publisher: "HostPro - Platform MC & EO Terdepan Sumatera Barat",
  category: "Education, Entertainment, Professional Services",
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_APP_URL || "https://hostpro.id"
  ),
  openGraph: {
    title:
      "HostPro - Platform #1 MC & EO Profesional dari UNP Padang, Sumatera Barat",
    description:
      "🎤 Platform digital PERTAMA dari UNP untuk marketplace MC, Event Organizer, dan public speaking training. Talent terverifikasi, booking mudah, harga terjangkau. Prototype platform yang akan menjadi rujukan industri entertainment Sumbar.",
    url: process.env.NEXT_PUBLIC_APP_URL || "https://hostpro.id",
    siteName: "HostPro - MC & EO Platform Sumatera Barat",
    locale: "id_ID",
    type: "website",
    images: [
      {
        url: "/images/og-image.png",
        width: 1080,
        height: 1080,
        alt: "HostPro - Platform MC & EO Profesional UNP Padang Sumatera Barat",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "HostPro - Platform #1 MC & EO dari UNP Padang",
    description:
      "🎤 Platform digital PERTAMA dari UNP untuk marketplace MC & Event Organizer profesional di Sumatera Barat. Talent terverifikasi, booking online, training berkualitas.",
    images: ["/images/og-image.png"],
    site: "@hostpro_unp",
    creator: "@ukkpk_unp",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  verification: {
    google: "cm5rq06dr8KhZPxUtUmwxlGozM7pfY7JZ1z3UGNFWyk",
    yandex: "your-yandex-verification-code",
  },
  alternates: {
    canonical: process.env.NEXT_PUBLIC_APP_URL || "https://hostpro.id",
  },
  other: {
    "google-site-verification": "cm5rq06dr8KhZPxUtUmwxlGozM7pfY7JZ1z3UGNFWyk",
    "msapplication-TileColor": "#2563eb",
    "theme-color": "#ffffff",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="id" suppressHydrationWarning>
      <head>
        {/* Midtrans Snap.js */}
        <script
          src={`${
            process.env.NEXT_PUBLIC_MIDTRANS_SNAP_URL ||
            "https://app.sandbox.midtrans.com/snap/snap.js"
          }`}
          data-client-key={process.env.NEXT_PUBLIC_MIDTRANS_CLIENT_KEY || ""}
        />
      </head>
      <body className={`${inter.className} overflow-x-hidden relative`}>
        <GoogleOAuthProviderWrapper>
          <AuthProvider>
            <SWRProvider>
              <WebSocketProvider>
                <NotificationProvider>
                  <div className="w-full overflow-hidden">
                    {children}
                    <Toaster />
                    <Sonner />
                  </div>
                </NotificationProvider>
              </WebSocketProvider>
            </SWRProvider>
          </AuthProvider>
        </GoogleOAuthProviderWrapper>
      </body>
    </html>
  );
}
