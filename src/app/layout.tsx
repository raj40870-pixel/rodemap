import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Roadmap AI - Personalized Career Guidance",
  description: "Generate a detailed, personalized career roadmap using advanced AI. Built with TypeScript, Tailwind CSS, and shadcn/ui.",
  keywords: ["Career", "Roadmap", "AI", "Next.js", "TypeScript", "Tailwind CSS"],
  authors: [{ name: "Roadmap AI Team" }],
  icons: {
    icon: "/favicon.ico",
  },
  openGraph: {
    title: "Roadmap AI",
    description: "Personalized career guidance with AI",
    url: "https://roadmap-ai.example.com",
    siteName: "Roadmap AI",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Roadmap AI",
    description: "Personalized career guidance with AI",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased bg-background text-foreground`}
      >
        {children}
        <Toaster />
      </body>
    </html>
  );
}
