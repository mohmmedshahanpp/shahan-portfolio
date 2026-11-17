import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { ScrollDirector } from "@/components/providers/ScrollDirector";
import { SmoothScroll } from "@/components/providers/SmoothScroll";
import { CanvasLayer } from "@/components/ui/CanvasLayer";
import { Cursor } from "@/components/ui/Cursor";
import { Navbar } from "@/components/ui/Navbar";
import { Preloader } from "@/components/ui/Preloader";
import { ProjectDetail } from "@/components/ui/ProjectDetail";
import { site } from "@/lib/content";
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
  metadataBase: new URL(site.url),
  title: { default: site.seoTitle, template: `%s · ${site.name}` },
  description: site.seoDescription,
  applicationName: site.name,
  keywords: [...site.keywords],
  authors: [{ name: site.name, url: site.url }],
  creator: site.name,
  publisher: site.name,
  category: "technology",
  alternates: { canonical: "/" },
  formatDetection: { email: false, telephone: false, address: false },
  openGraph: {
    type: "profile",
    url: "/",
    siteName: site.name,
    title: site.seoTitle,
    description: site.seoDescription,
    locale: "en_IN",
    firstName: site.name.split(" ")[0],
    lastName: site.name.split(" ").slice(1).join(" "),
  },
  twitter: { card: "summary_large_image", title: site.seoTitle, description: site.seoDescription },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1, "max-video-preview": -1 },
  },
  appleWebApp: { title: site.name, statusBarStyle: "black-translucent" },
};

export const viewport: Viewport = {
  themeColor: "#09090b",
  colorScheme: "dark",
};

/**
 * Without JavaScript: drop the loader, show content that would animate in, and
 * let the gallery track scroll sideways instead of being driven by page scroll.
 */
const NO_SCRIPT_CSS =
  "#preloader{display:none}[data-reveal]{opacity:1!important;transform:none!important}[data-gallery]{overflow-x:auto!important}";

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} antialiased`}>
      <body>
        <SmoothScroll>
          <ScrollDirector />
          <CanvasLayer />
          <Navbar />
          {children}
          <ProjectDetail />
          <Preloader />
          <Cursor />
        </SmoothScroll>
        <noscript>
          <style>{NO_SCRIPT_CSS}</style>
        </noscript>
      </body>
    </html>
  );
}
