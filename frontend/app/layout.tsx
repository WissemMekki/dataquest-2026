import type { Metadata } from "next";
import "./globals.css";
import Sidebar from "@/components/layout/Sidebar";

export const metadata: Metadata = {
  title: "OLEA Insurance Bundle Recommender",
  description: "Predict the best insurance coverage bundle for any customer profile",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased">
        <Sidebar />
        <main className="md:ml-60 min-h-screen p-6 md:p-10">{children}</main>
      </body>
    </html>
  );
}
