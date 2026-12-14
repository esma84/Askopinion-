import type { Metadata } from "next";
import { Manrope, Syne } from "next/font/google";
import "./globals.css";

const display = Syne({ subsets: ["latin", "latin-ext"], variable: "--font-display" });
const body = Manrope({ subsets: ["latin", "latin-ext"], variable: "--font-body" });

export const metadata: Metadata = {
  title: "İdeaResearch",
  description: "Fikrini yaz, bulunan şirket ve fon kayıtlarını gör.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="tr">
      <body className={`${display.variable} ${body.variable}`}>
        <div className="shell">
          <header className="topbar">
            <div className="brand">
              <strong>İdeaResearch</strong>
            </div>
          </header>
          {children}
        </div>
      </body>
    </html>
  );
}
