import type { Metadata } from "next";
import { Fraunces, Source_Sans_3 } from "next/font/google";
import "./globals.css";

const display = Fraunces({
  subsets: ["latin"],
  variable: "--font-fraunces",
  display: "swap",
});

const ui = Source_Sans_3({
  subsets: ["latin"],
  variable: "--font-source-sans",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Shy Critters – Free Interactive Classroom Noise Meter",
  description:
    "Make quiet time magical. A free game-like classroom noise meter for teachers — students need no devices or accounts.",
  metadataBase: new URL("https://shycritters.com"),
  alternates: {
    canonical: "/",
  },
  openGraph: {
    title: "Shy Critters – Free Interactive Classroom Noise Meter",
    description:
      "Make quiet time magical with shy forest critters that appear when the classroom finds its voice.",
    url: "https://shycritters.com",
    siteName: "Shy Critters",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${display.variable} ${ui.variable}`}>
      <body style={{ fontFamily: "var(--font-source-sans), var(--sc-font-ui)" }}>
        {children}
      </body>
    </html>
  );
}
