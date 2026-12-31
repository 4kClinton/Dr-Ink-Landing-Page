"use client";

import { useEffect } from "react";

const CONVEX_URL = process.env.NEXT_PUBLIC_CONVEX_URL;

// Renders the original artifact markup (inert <script type="application/json">
// data block included) and then executes the original behavior script once the
// markup is in the DOM — mirroring how the script ran at the end of <body>.
//
// `work`, `recent`, `styles` and `pricing` are as of the last server render. Once a visitor opens
// a page that uses them we also subscribe to Convex, so changes made in the
// booking system's Theme section show up without a refresh.
const LIVE = {
  home: ["recent", "pricing"],
  work: ["work"],
  styles: ["styles"],
  pricing: ["pricing"],
  book: ["pricing", "styles"],
};

export default function SiteClient({ html, rest, titles, script, work, recent, styles, pricing }) {
  useEffect(() => {
    let client;
    let stopped = false;

    let modules;
    const connect = async () => {
      modules ??= Promise.all([import("convex/browser"), import("convex/server")]);
      const [{ ConvexClient }, { anyApi }] = await modules;
      if (!stopped) client ??= new ConvexClient(CONVEX_URL);
      return { client, api: anyApi };
    };

    const live = new Set();
    const onPage = async (e) => {
      const names = (LIVE[e.detail] ?? []).filter((n) => !live.has(n));
      if (!CONVEX_URL || !names.length) return;
      names.forEach((n) => live.add(n));
      const { api } = await connect();
      if (stopped) return;
      names.forEach((name) =>
        client.onUpdate(
          api.website[name],
          {},
          (data) => window.dispatchEvent(new CustomEvent(`${name}:data`, { detail: data })),
          (err) => console.error(`Live ${name} updates unavailable`, err),
        ),
      );
    };

    // What the booking form in behavior.js needs from the booking system.
    window.__BOOKING__ = CONVEX_URL && {
      /** Calls back with the open start times now and whenever they change. Returns a stop function. */
      watchSlots(sizeKey, onData, onError) {
        let off;
        let done = false;
        connect().then(({ api }) => {
          if (!done && !stopped) off = client.onUpdate(api.webBookings.openSlots, { sizeKey }, onData, onError);
        }, onError);
        return () => {
          done = true;
          off?.();
        };
      },
      async upload(blob) {
        const { api } = await connect();
        const url = await client.mutation(api.webBookings.uploadUrl, {});
        const res = await fetch(url, { method: "POST", headers: { "Content-Type": blob.type }, body: blob });
        if (!res.ok) throw new Error(`upload ${res.status}`);
        return (await res.json()).storageId;
      },
      async send(args) {
        const { api } = await connect();
        return client.mutation(api.webBookings.request, args);
      },
    };
    // Before the script runs: it fires `pagechange` for the first page on boot.
    window.addEventListener("pagechange", onPage);

    // The server only sends the requested page's section in the HTML.
    const slot = document.querySelector("template[data-rest]");
    slot?.insertAdjacentHTML("beforebegin", rest);
    slot?.remove();

    window.__TITLES__ = titles;
    window.__WORK__ = work;
    window.__RECENT__ = recent;
    window.__STYLES__ = styles;
    window.__PRICING__ = pricing;
    const el = document.createElement("script");
    el.textContent = script;
    document.body.appendChild(el);
    return () => {
      stopped = true;
      window.removeEventListener("pagechange", onPage);
      client?.close();
      el.remove();
    };
    // Mount once: the props are only the starting point, Convex takes over from there.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [script]);

  // Hidden pricing is hidden from the first paint, before the script runs.
  return <div className={pricing?.visible === false ? "no-pricing" : undefined} data-site dangerouslySetInnerHTML={{ __html: html }} />;
}
