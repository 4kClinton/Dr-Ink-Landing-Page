import fs from "node:fs";
import path from "node:path";
import { redirect } from "next/navigation";
import SiteClient from "../SiteClient";
import { getContent } from "../../lib/content";
import { PAGES, SITE_NAME, businessJsonLd, pathOf } from "../../lib/seo";

// Refresh the server-rendered gallery at most once a minute.
export const revalidate = 60;

// "/" is home and every other section has its own URL (/work, /styles, ...), so
// each can be found and shared by itself. Anything else is a 404.
export const dynamicParams = false;
export function generateStaticParams() {
  return Object.keys(PAGES).map((name) => ({ page: name === "home" ? [] : [name] }));
}

const pageName = async (params) => (await params).page?.[0] ?? "home";

export async function generateMetadata({ params }) {
  const name = await pageName(params);
  const { title, description, noindex } = PAGES[name];
  const images = [{ url: "/opengraph-image.png", width: 1200, height: 630, alt: "Dr.Ink: turning skin into living art" }];
  return {
    title,
    description,
    alternates: { canonical: pathOf(name) },
    openGraph: { type: "website", locale: "en_KE", siteName: SITE_NAME, title, description, url: pathOf(name), images },
    twitter: { card: "summary_large_image", title, description, images },
    robots: noindex ? { index: false } : { index: true, "max-image-preview": "large" },
  };
}

/**
 * The markup with only the requested section in it, so each URL's HTML is about
 * one thing. `rest` is the other sections, which SiteClient puts back before the
 * behavior script runs.
 */
function splitPages(body, active) {
  const end = body.indexOf("</main>");
  const [before, ...sections] = body.slice(0, end).split(/(?=<section class="page" data-page=")/);
  let shown = "";
  let rest = "";
  for (const s of sections) {
    const open = s.slice(0, s.indexOf(">")).replace(/ hidden$/, "");
    const tail = s.slice(s.indexOf(">"));
    if (s.includes(`data-page="${active}"`)) shown = open + tail;
    else rest += `${open} hidden${tail}`;
  }
  return { html: `${before}${shown}<template data-rest></template>${body.slice(end)}`, rest };
}

// Server Component: read the exact markup + behavior extracted from the
// original artifact, then hand them to the client component. This keeps the
// giant inline SVG artwork and the hand-written vanilla JS as authored.
export default async function Page({ params }) {
  const name = await pageName(params);
  const contentDir = path.join(process.cwd(), "content");
  const body = fs.readFileSync(path.join(contentDir, "body.html"), "utf8");
  const script = fs.readFileSync(path.join(contentDir, "behavior.js"), "utf8");
  const [work, recent, styles, pricing] = await Promise.all(["work", "recent", "styles", "pricing"].map(getContent));
  if (name === "pricing" && pricing?.visible === false) redirect("/");
  const titles = Object.fromEntries(Object.entries(PAGES).map(([k, p]) => [k, p.title]));
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(businessJsonLd).replace(/</g, "\\u003c") }}
      />
      <SiteClient {...splitPages(body, name)} titles={titles} script={script} work={work} recent={recent} styles={styles} pricing={pricing} />
    </>
  );
}
