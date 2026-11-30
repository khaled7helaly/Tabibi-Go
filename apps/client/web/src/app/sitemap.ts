import type { MetadataRoute } from "next";

const BASE = "https://tabibigo.com";

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();

  const staticPages: Array<{
    path: string;
    priority: number;
    changeFrequency: MetadataRoute.Sitemap[number]["changeFrequency"];
  }> = [
    { path: "", priority: 1.0, changeFrequency: "daily" },
    { path: "/services", priority: 0.9, changeFrequency: "daily" },
    { path: "/about", priority: 0.7, changeFrequency: "monthly" },
    { path: "/contact", priority: 0.5, changeFrequency: "yearly" }
  ];

  return staticPages.map(({ path, priority, changeFrequency }) => ({
    url: `${BASE}${path}`,
    lastModified: now,
    changeFrequency,
    priority,
    alternates: {
      languages: {
        "x-default": `${BASE}${path || "/"}`,
        en: `${BASE}${path || "/"}`,
        ar: `${BASE}/ar${path}`
      }
    }
  }));
}
