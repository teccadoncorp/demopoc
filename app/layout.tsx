import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "SafeGuard Platform — POC",
  description: "Personal safety + health platform. One backend, two products.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased">{children}</body>
    </html>
  );
}
