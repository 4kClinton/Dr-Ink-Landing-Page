import "./globals.css";

export const metadata = {
  title: "Dr.Ink Tattoos",
  description:
    "Fine-line tattoos by Dr.Ink in Nairobi and Kericho. Custom floral, script and minimal pieces. Book online with a 20% M-Pesa deposit.",
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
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
