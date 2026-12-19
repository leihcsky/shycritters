import type { Metadata, Viewport } from "next";
import { Fraunces, Source_Sans_3 } from "next/font/google";
import Script from "next/script";
import "./globals.css";

const GTM_ID = "GTM-56992CRV";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#f7f0e4",
};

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
    "Teachers: project this free classroom noise meter. Quiet brings forest critters to the board—no student devices, no login, audio stays local.",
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
      "Teachers: project this free classroom noise meter. Quiet brings forest critters to the board—no student devices, audio stays local.",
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
      "Teachers: project this free classroom noise meter. Quiet brings forest critters to the board—no student devices, audio stays local.",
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
        <Script id="gtm-datalayer" strategy="afterInteractive">
          {`
            window.dataLayer = window.dataLayer || [];
            function gtag(){dataLayer.push(arguments);}
            gtag('js', new Date());
          `}
        </Script>
        <Script
          src={`https://www.googletagmanager.com/gtm.js?id=${GTM_ID}`}
          strategy="afterInteractive"
        />
        <noscript>
          <iframe
            src={`https://www.googletagmanager.com/ns.html?id=${GTM_ID}`}
            height="0"
            width="0"
            style={{ display: "none", visibility: "hidden" }}
            title="Google Tag Manager"
          />
        </noscript>
        {children}
      </body>
    </html>
  );
}
