import type { Metadata, Viewport } from "next";
import type { CSSProperties } from "react";
import { JetBrains_Mono, Vazirmatn } from "next/font/google";
import { AppProviders } from "@/components/providers/AppProviders";
import "./globals.css";

const vazirmatn = Vazirmatn({
  variable: "--font-vazir",
  subsets: ["arabic", "latin"],
  weight: ["400", "500", "600", "700", "800"],
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-mono",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
});

export const metadata: Metadata = {
  title: "کرنو | آموزش تعاملی لینوکس",
  description: "کرنو، مسیر تعاملی و خودکفای یادگیری مهارت‌های لینوکس و آمادگی برای آزمون LPIC-1 است.",
  applicationName: "کرنو",
  appleWebApp: {
    capable: true,
    title: "کرنو",
    statusBarStyle: "default",
  },
  icons: {
    icon: "/favicon.svg",
    apple: "/icons/apple-touch-icon.png",
  },
};

export const viewport: Viewport = {
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#F4F6F9" },
    { media: "(prefers-color-scheme: dark)", color: "#0E1621" },
  ],
};

const themeScript = `(function(){try{if(window.localStorage.getItem("kerno-theme")==="dark"){document.documentElement.classList.add("dark")}}catch(error){}})();`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="fa"
      dir="rtl"
      suppressHydrationWarning
      className={`${vazirmatn.variable} ${jetbrainsMono.variable} h-full antialiased`}
      style={{ "--kerno-font-mono": jetbrainsMono.style.fontFamily } as CSSProperties}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="min-h-full">
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
