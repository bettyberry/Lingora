import type { Metadata } from "next";
import { Inter, Noto_Sans_Ethiopic, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-plus-jakarta",
  weight: ["500", "600", "700", "800"],
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  weight: ["400", "500", "600"],
  display: "swap",
});

const notoEthiopic = Noto_Sans_Ethiopic({
  subsets: ["ethiopic"],
  variable: "--font-noto-ethiopic",
  weight: ["400", "500", "600"],
  display: "swap",
  preload: false,
});

export const metadata: Metadata = {
  title: {
    default: "Lingora",
    template: "%s | Lingora",
  },
  description:
    "Build speaking confidence through friendly, judgment-free AI conversations. Practise English and upcoming languages at your own pace with Amharic or English explanations.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${plusJakarta.variable} ${inter.variable} ${notoEthiopic.variable}`}
    >
      <body
        suppressHydrationWarning
        className="min-h-screen bg-[#F6F4FF] text-[#1E1740] antialiased"
      >
        {children}
      </body>
    </html>
  );
}
