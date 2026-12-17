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
  title: "Free Classroom Noise Meter for Teachers | ShyCritters",
  description:
    "Free browser classroom noise meter that rewards quiet with forest critters. No student devices, no login, audio stays on your computer. Set a volume goal and project to the board.",
  metadataBase: new URL("https://shycritters.com"),
  alternates: {
    canonical: "/",
  },
  keywords: [
    "classroom noise meter",
    "classroom noise monitor",
    "noise meter for teachers",
    "classroom volume meter",
    "free classroom noise meter",
  ],
  robots: {
    index: true,
    follow: true,
  },
  icons: {
    // Root paths — GSC / crawlers expect conventional favicon names.
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: "/favicon.svg", type: "image/svg+xml" },
    ],
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180" }],
    shortcut: ["/favicon.ico"],
  },
  openGraph: {
    title: "Free Classroom Noise Meter for Teachers | ShyCritters",
    description:
      "Project a calm forest meadow that fills with shy critters while your class stays under the volume goal. Free, no student devices, audio stays local.",
    url: "https://shycritters.com/",
    siteName: "ShyCritters",
    type: "website",
    locale: "en_US",
    images: [
      {
        url: "/brand/preview-lockup.png",
        width: 1200,
        height: 630,
        alt: "ShyCritters classroom noise meter brand mark",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Free Classroom Noise Meter for Teachers | ShyCritters",
    description:
      "Browser classroom noise meter that rewards quiet with forest critters. Free for teachers — students need nothing.",
    images: ["/brand/preview-lockup.png"],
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
