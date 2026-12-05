import type { Metadata } from "next";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import { Analytics } from "@vercel/analytics/next";
import { appearanceScript, defaultAppearance } from "@/lib/appearance";
import { SiteHeader } from "./components/SiteHeader";
import "./globals.css";

export const metadata: Metadata = {
  title: "SiuuuPHULON Archive",
  description: "PHULON DUYLON Song cho siuuu",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="vi"
      data-appearance={defaultAppearance.appearance}
      data-theme={defaultAppearance[defaultAppearance.appearance]}
      suppressHydrationWarning
      className={`${GeistSans.variable} ${GeistMono.variable} h-full antialiased`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: appearanceScript }} />
      </head>
      <body className="min-h-full">
        <div className="glass-bg site-shell">
          <SiteHeader />
          {children}
        </div>
        <Analytics />
      </body>
    </html>
  );
}
