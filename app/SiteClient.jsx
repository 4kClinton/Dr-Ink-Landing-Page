"use client";

import { useEffect } from "react";

// Renders the original artifact markup (inert <script type="application/json">
// data block included) and then executes the original behavior script once the
// markup is in the DOM — mirroring how the script ran at the end of <body>.
export default function SiteClient({ html, script }) {
  useEffect(() => {
    const el = document.createElement("script");
    el.textContent = script;
    document.body.appendChild(el);
    return () => {
      el.remove();
    };
  }, [script]);

  return <div dangerouslySetInnerHTML={{ __html: html }} />;
}
