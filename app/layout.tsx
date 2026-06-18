import type { Metadata } from "next";
import "./globals.css";
import Sidebar from "./_components/Sidebar";

export const metadata: Metadata = {
  title: "TBA Lab - Teori Bahasa & Automata",
  description:
    "Interactive tool for DFA testing, Regex to NFA conversion, DFA minimization, and DFA equivalence checking.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" suppressHydrationWarning>
      <body suppressHydrationWarning>
        <Sidebar />
        <main className="main-content">{children}</main>
      </body>
    </html>
  );
}
