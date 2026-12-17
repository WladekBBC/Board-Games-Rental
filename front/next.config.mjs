/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Images are served through the custom loader in src/lib/utils/imageLoader.ts,
  // so arbitrary game cover URLs entered by the admin are supported.
  images: {
    dangerouslyAllowSVG: true,
    contentSecurityPolicy: "default-src 'self'; script-src 'none'; sandbox;",
  },
  output: "standalone",
};

export default nextConfig;
