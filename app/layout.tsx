import type { Metadata } from "next";
import { Bai_Jamjuree, Mitr } from "next/font/google";
import "./globals.css";

const baiJamjuree = Bai_Jamjuree({
  subsets: ["thai", "latin"],
  weight: ["300", "400", "500"],
  variable: "--font-display",
  display: "swap",
});

const mitr = Mitr({
  subsets: ["thai", "latin"],
  weight: ["300", "400"],
  variable: "--font-body",
  display: "swap",
});

export const metadata: Metadata = {
  title: "เสียงฝนเมืองไทย",
  description: "เสียงฝนตกหลังคาสังกะสี/กระเบื้อง/เต็นท์ผ้าใบ สังเคราะห์สดด้วย Web Audio API ไม่มีไฟล์เสียง",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="th" className={`${baiJamjuree.variable} ${mitr.variable}`}>
      <head>
        <script
          defer
          src="https://umami-host-peerapongsms-projects.vercel.app/script.js"
          data-website-id="3f09453d-0b39-443e-8845-5e65611cc58a"
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
