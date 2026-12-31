import { getContent } from "../lib/content";
import { SITE_URL, listedPages, pathOf } from "../lib/seo";

export const revalidate = 60;

export default async function sitemap() {
  return listedPages(await getContent("pricing")).map((name) => ({ url: SITE_URL + pathOf(name) }));
}
