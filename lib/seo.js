// What search engines and AI assistants are told about the site. Keep the facts
// here in step with the copy in content/body.html.

// SITE_URL wins; otherwise Vercel's production domain, which becomes the custom
// domain by itself once one is added to the project.
const host = process.env.VERCEL_PROJECT_PRODUCTION_URL;
export const SITE_URL = (process.env.SITE_URL || (host ? `https://${host}` : "http://localhost:3000")).replace(/\/+$/, "");

export const SITE_NAME = "Dr.Ink Tattoos";
export const INSTAGRAM = "https://www.instagram.com/dr.inktattoos_/";
export const TIKTOK = "https://www.tiktok.com/@dr.inktattoos_";
export const PHONE = "+254796205375";

export const pathOf = (name) => (name === "home" ? "/" : `/${name}`);

// One entry per `data-page` section in content/body.html.
export const PAGES = {
  home: {
    title: "Tattoo Artist in Nairobi, Kenya | Dr.Ink Tattoos",
    description:
      "Looking for a tattoo in Nairobi? Dr.Ink draws custom fine-line, floral, script and minimal tattoos in Nairobi, Kericho and Watamu, Kenya. Book online.",
  },
  work: {
    title: "Tattoo Portfolio: Work Done in Kenya | Dr.Ink Tattoos",
    description:
      "Browse tattoos by Dr.Ink, a Nairobi tattoo artist: fine-line, small and minimal pieces from Nairobi, Kericho and Watamu. Find an idea and book your own.",
  },
  styles: {
    title: "Tattoo Styles: Fine Line, Floral, Script | Dr.Ink Nairobi",
    description:
      "Compare fine-line, floral, script, micro, ornamental and landscape tattoos: typical size, session time and best placement. Drawn from scratch in Nairobi.",
  },
  pricing: {
    title: "Tattoo Prices in Nairobi, Kenya | Dr.Ink Tattoos",
    description:
      "How much does a tattoo cost in Nairobi? See Dr.Ink's prices by size, estimate your piece and learn how the deposit works. Pay by M-Pesa or cash.",
  },
  book: {
    title: "Book a Tattoo in Nairobi | Dr.Ink Tattoos",
    description:
      "Book a tattoo appointment in Nairobi, a house call, or a tour date in Kericho or Watamu. Send your idea and pick a date. Nothing to pay on the site.",
  },
  aftercare: {
    title: "Tattoo Aftercare Guide, Day by Day | Dr.Ink Tattoos",
    description:
      "How to look after a new tattoo, from the first day to a month and beyond: washing, moisturising, sun, swimming, what to buy and when to see a doctor.",
  },
  about: {
    title: "About Clint Kibet, Nairobi Tattoo Artist | Dr.Ink Tattoos",
    description:
      "Clint Kibet is the tattoo artist behind Dr.Ink, working in Nairobi, Kericho and Watamu since 2022. Mostly fine-line floral and script tattoos.",
  },
  faq: {
    title: "Getting a Tattoo in Nairobi: Questions Answered | Dr.Ink",
    description:
      "Does it hurt? How old do you have to be? Do you do house calls? Answers about getting a tattoo in Nairobi with Dr.Ink: booking, deposits and healing.",
  },
  gift: {
    title: "Tattoo Gift Cards | Dr.Ink Tattoos",
    description: "Give someone their next tattoo with a Dr.Ink gift card.",
    // Payments on this page are still simulated. Remove once they are real.
    noindex: true,
  },
  contact: {
    title: "Contact and Locations: Nairobi, Kericho, Watamu | Dr.Ink Tattoos",
    description:
      "Reach Dr.Ink Tattoos in Nairobi, Kenya. Open Tuesday to Saturday, 10:00 to 18:00, by appointment. House calls in Nairobi, tour weeks in Kericho and Watamu.",
  },
  policies: {
    title: "Booking Policy | Dr.Ink Tattoos",
    description: "Deposits, rescheduling, age and ID, health and free touch-ups: the booking policy at Dr.Ink Tattoos, Nairobi.",
  },
};

/** Pages worth finding. Pricing is only one of them while it's switched on in the booking system. */
export const listedPages = (pricing) =>
  Object.keys(PAGES).filter((n) => !PAGES[n].noindex && !(n === "pricing" && pricing?.visible === false));

/** schema.org description of the business. No street address: there is no shop, and clients get the location on booking. */
export const businessJsonLd = {
  "@context": "https://schema.org",
  "@type": "TattooParlor",
  "@id": `${SITE_URL}/#business`,
  name: SITE_NAME,
  alternateName: ["Dr.Ink", "Dr Ink Tattoos"],
  description: PAGES.home.description,
  url: SITE_URL,
  telephone: PHONE,
  image: `${SITE_URL}/opengraph-image.png`,
  address: { "@type": "PostalAddress", addressLocality: "Nairobi", addressCountry: "KE" },
  areaServed: ["Nairobi", "Kericho", "Watamu"].map((name) => ({
    "@type": "City",
    name,
    containedInPlace: { "@type": "Country", name: "Kenya" },
  })),
  openingHoursSpecification: {
    "@type": "OpeningHoursSpecification",
    dayOfWeek: ["Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
    opens: "10:00",
    closes: "18:00",
  },
  founder: { "@type": "Person", name: "Clint Kibet", jobTitle: "Tattoo artist" },
  currenciesAccepted: "KES",
  paymentAccepted: "M-Pesa, Cash",
  knowsAbout: ["Fine-line tattoos", "Floral tattoos", "Script tattoos", "Minimalist tattoos", "Ornamental tattoos", "Tattoo aftercare"],
  sameAs: [INSTAGRAM, TIKTOK],
  potentialAction: { "@type": "ReserveAction", target: `${SITE_URL}/book` },
};
