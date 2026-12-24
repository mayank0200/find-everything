import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  const routes = [
    "",
    "/explore",
    "/categories",
    "/nearby",
    "/deals",
    "/compare",
    "/find-ai",
    "/trip-planner",
    "/find-my-deal",
    "/surprise-me",
    "/meet-halfway",
    "/city-pulse",
    "/timefit",
    "/product-finder",
    "/cost-calculator",
    "/snap-and-find",
    "/list-your-business",
    "/about",
    "/contact",
    "/careers",
    "/help",
    "/privacy",
    "/terms",
    "/cancellation",
  ];
  return routes.map((route) => ({
    url: `${base}${route}`,
    lastModified: new Date(),
    changeFrequency: route === "" ? "daily" : "weekly",
    priority: route === "" ? 1 : 0.8,
  }));
}
