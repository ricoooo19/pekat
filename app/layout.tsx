import "./globals.css";
import type { ReactNode } from "react";

export const metadata = { title: "Kas Tahlilan", description: "Pengelola uang kas tahlilan" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="id">
      <body>{children}</body>
    </html>
  );
}
