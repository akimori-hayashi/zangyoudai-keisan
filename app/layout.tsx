import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "残業代計算ツール",
  description: "労働時間・残業代を簡単に計算できるツール。時間外労働・深夜労働・休日労働の割増賃金を自動計算します。",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ja">
      <body className="antialiased">
        {children}
      </body>
    </html>
  );
}
