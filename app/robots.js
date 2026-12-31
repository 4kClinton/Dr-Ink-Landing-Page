import { SITE_URL } from "../lib/seo";

// Everyone is welcome, AI crawlers (GPTBot, ClaudeBot, PerplexityBot, ...) included.
export default function robots() {
  return { rules: { userAgent: "*", allow: "/" }, sitemap: `${SITE_URL}/sitemap.xml` };
}
