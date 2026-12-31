import "./globals.css";
import { PAGES, SITE_URL } from "../lib/seo";

export const metadata = {
  // Each page sets its own title and description, see lib/seo.js.
  metadataBase: new URL(SITE_URL),
  title: PAGES.home.title,
  description: PAGES.home.description,
  verification: { google: process.env.GOOGLE_SITE_VERIFICATION },
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en-KE">
      <head>
        {/* Fonts — reproduced exactly from the original artifact <head> */}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Instrument+Sans:wght@400..700&family=Unbounded:wght@300..600&display=swap"
        />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Neonderthaw&text=Tatos&display=swap"
        />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Ms+Madi&text=amniMClt&display=swap"
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
