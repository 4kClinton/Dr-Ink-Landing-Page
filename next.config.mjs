/** @type {import('next').NextConfig} */
const nextConfig = {
  // The original artifact is a vanilla-JS SPA that mounts once and manages its
  // own DOM. Strict Mode would double-invoke the mount effect in dev and run
  // the behavior script twice, so we keep it off to preserve exact behavior.
  reactStrictMode: false,
  // The page re-renders on the server every minute (see app/page.jsx) and reads
  // these files each time, so they have to ship with the server bundle.
  outputFileTracingIncludes: { "/": ["./content/**/*"] },
};

export default nextConfig;
