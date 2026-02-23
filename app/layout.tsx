import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Meow!",
  description: "Pixel-art cat simulation game",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
