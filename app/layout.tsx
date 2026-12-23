import type { Metadata, Viewport } from "next";
import { Playfair_Display, Inter } from "next/font/google";
import AppShell from "@/components/AppShell";
import "./globals.css";
import NativeKeyboard from "@/components/NativeKeyboard";

const heading = Playfair_Display({ subsets: ["latin"], variable: "--font-heading" });
const body = Inter({ subsets: ["latin"], variable: "--font-body" });

export const metadata: Metadata = {
  title: "Guardian's Embrace",
  description: "Read the King James Bible, follow a reading plan and serve with Guardian's Embrace.",
};

export const viewport: Viewport = {
  // Lets the header reach under the iPhone's status bar. The safe-top and
  // safe-bottom classes keep the content clear of it.
  viewportFit: "cover",
  themeColor: "#14120c",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${heading.variable} ${body.variable}`}>
      <body className="font-[family-name:var(--font-body)] antialiased bg-[#E9E4D8] md:py-6">
        <NativeKeyboard />
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
