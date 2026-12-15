import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import { AppBootstrap } from "@/components/domain/AppBootstrap";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "600", "800"],
  variable: "--font-plus-jakarta",
  display: "swap",
});

export const metadata: Metadata = {
  title: "SquadOrder — Order together. Split fairly.",
  description:
    "College group food ordering prototype for Swiggy Food for Thought 2.0. Pick food from any restaurant, pay only your share, get it delivered together.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#FC8019",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${plusJakarta.variable} h-full antialiased`}>
      <body className="min-h-full bg-[#FFF1E4] text-[#1F1F1F] font-sans">
        <AppBootstrap>{children}</AppBootstrap>
      </body>
    </html>
  );
}
