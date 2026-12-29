import type { Metadata, Viewport } from "next";
import type { CSSProperties } from "react";
import { JetBrains_Mono, Vazirmatn } from "next/font/google";
import { ThemeProvider } from "@/components/providers/ThemeProvider";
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
};

export const viewport: Viewport = {
  viewportFit: "cover",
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
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  );
}
