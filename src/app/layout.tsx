import type { Metadata } from "next";
import { Goudy_Bookletter_1911 } from "next/font/google";
import "./globals.css";

const goudy = Goudy_Bookletter_1911({
  weight: "400",
  variable: "--font-goudy",
  subsets: ["latin"],
  display: "swap",
  fallback: ["Georgia", "serif"],
});

export const metadata: Metadata = {
  title: "nightFM — bring the building to life",
  description:
    "A little music. A building full of life. Drop a track and watch apartment windows light up to your sound.",
  applicationName: "nightFM",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${goudy.variable} h-full antialiased`}>
      <body>{children}</body>
    </html>
  );
}
