import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "MultiAI — One chat. Every mind.",
  description: "Chat with multiple AI models, compare answers, or let them collaborate."
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="sv"><body>{children}</body></html>;
}