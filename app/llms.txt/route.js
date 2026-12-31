import { getContent } from "../../lib/content";
import { INSTAGRAM, PHONE, PAGES, SITE_URL, TIKTOK, listedPages, pathOf } from "../../lib/seo";

export const revalidate = 60;

const kes = (n) => `KES ${n.toLocaleString("en-US")}`;

// A plain-text summary for AI assistants (llmstxt.org). Prices only appear while
// they are switched on in the booking system.
export async function GET() {
  const pricing = await getContent("pricing");
  const tiers = pricing?.visible ? pricing.tiers.filter((t) => t.minKes) : [];
  const prices = tiers.length
    ? `\n## Prices\n\n${tiers
        .map((t) => `- ${t.name} (${t.size}, ${t.session}): ${t.maxKes ? `${kes(t.minKes)} to ${kes(t.maxKes)}` : `from ${kes(t.minKes)}`}`)
        .join("\n")}\n\nThe final price is agreed with the client before the session.\n`
    : "";

  const text = `# Dr.Ink Tattoos

> Dr.Ink Tattoos is a tattoo artist in Nairobi, Kenya, specialising in custom fine-line, floral, script and minimal tattoos. Sessions are by appointment in Nairobi, with house calls in the city and tour weeks in Kericho and Watamu.

## Key facts

- Artist: Clint Kibet, tattooing since 2022
- Locations: Nairobi (exact location sent once a booking is confirmed), house calls anywhere in Nairobi for a travel fee, tour weeks in Kericho and Watamu
- Hours: Tuesday to Saturday, 10:00 to 18:00, by appointment
- Styles: fine line, floral and botanical, script and lettering, micro and minimal, ornamental (mandalas, dotwork), local landscapes
- Designs: drawn from scratch for each client, who can bring references; other artists' tattoos are not copied line for line
- Booking: free request at ${SITE_URL}/book; a 20% deposit, agreed afterwards, confirms the date
- Payment: M-Pesa or cash
- Touch-ups: one free within 8 weeks if the aftercare guide was followed
- Age: 18 or older, with a valid ID
- Phone: ${PHONE}
- Instagram: ${INSTAGRAM}
- TikTok: ${TIKTOK}
${prices}
## Pages

${listedPages(pricing)
  .map((n) => `- [${PAGES[n].title.split(" | ")[0]}](${SITE_URL}${pathOf(n)}): ${PAGES[n].description}`)
  .join("\n")}
`;
  return new Response(text, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
