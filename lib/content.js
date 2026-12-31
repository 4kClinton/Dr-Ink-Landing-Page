// Published content from the booking system's Convex backend: `work` is the
// gallery, `recent` the home page's "Recent work", `styles` and `pricing` those
// two pages. If it can't be reached the site still renders, with the original
// content.
export async function getContent(name) {
  const url = process.env.NEXT_PUBLIC_CONVEX_URL;
  if (!url) return null;
  try {
    const res = await fetch(`${url}/api/query`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ path: `website:${name}`, args: {}, format: "json" }),
      signal: AbortSignal.timeout(5000),
      next: { revalidate: 60 },
    });
    const body = await res.json();
    return body.status === "success" ? body.value : null;
  } catch {
    return null;
  }
}
