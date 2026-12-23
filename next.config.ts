import type { NextConfig } from "next";
import { PHASE_DEVELOPMENT_SERVER } from "next/constants";

// Separate folders: `next build` overwriting `.next` crashes a running dev server.
export default function nextConfig(phase: string): NextConfig {
  return {
    distDir: phase === PHASE_DEVELOPMENT_SERVER ? ".next-dev" : ".next",
    // Old Wix URLs (ORIGINAL-SITE-ANALYSIS.md section 2) to the nearest new page.
    async redirects() {
      const to = (d: string, ...from: string[]) => from.map((source) => ({ source, destination: d, permanent: true }));
      return [
        ...to("/about", "/about-1", "/copy-of-stories"),
        ...to("/services", "/waste-management", "/about-4", "/blank", "/copy-of-green-tech", "/projects", "/plans-pricing", "/general-7", "/challenges"),
        ...to("/gallery", "/copy-of-facility-management-1", "/items", "/items/:path*"),
        ...to("/careers", "/jobs-1", "/jobs-1/:path*"),
        ...to("/contact", "/contact-3"),
      ];
    },
  };
}
