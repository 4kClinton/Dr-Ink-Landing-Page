import fs from "node:fs";
import path from "node:path";
import SiteClient from "./SiteClient";

// Server Component: read the exact markup + behavior extracted from the
// original artifact at build/request time, then hand them to the client
// component. This keeps the giant inline SVG artwork and the hand-written
// vanilla JS byte-for-byte identical to the source.
export default function Page() {
  const contentDir = path.join(process.cwd(), "content");
  const html = fs.readFileSync(path.join(contentDir, "body.html"), "utf8");
  const script = fs.readFileSync(path.join(contentDir, "behavior.js"), "utf8");
  return <SiteClient html={html} script={script} />;
}
