import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "SportPlanner API",
  description: "Backend API for SportPlanner"
};

export default function RootLayout({
  children
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
