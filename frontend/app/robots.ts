import type { MetadataRoute } from "next";

// Preview only: ask every crawler to stay out.
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", disallow: "/" } };
}
