import type { Metadata, Viewport } from "next";
import "@fontsource-variable/unbounded";
import "./globals.css";
import "./desk.css";

export const metadata: Metadata = {
  title: "TreinerLM",
  description:
    "TreinerLM — Treino de poker MTT e consulta manual de tabelas pré-flop.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#000000",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR">
      <body className="min-h-screen bg-[#05070B] text-[#F8FAFC] antialiased overflow-x-hidden">
        {children}
      </body>
    </html>
  );
}
