import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "آگاه | شناخت عمیق‌تر خود",
  description: "پلتفرم ارزیابی شخصیت، خودشناسی و رشد فردی",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="fa" dir="rtl"><body>{children}</body></html>;
}
