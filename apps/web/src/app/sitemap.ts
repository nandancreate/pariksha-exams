import type { MetadataRoute } from "next";
import { getExams, getPyqPapers } from "@/lib/data";
import { getBaseUrl } from "@/lib/site";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = getBaseUrl();
  const now = new Date();
  const [exams, papers] = await Promise.all([getExams(), getPyqPapers()]);

  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: `${baseUrl}/`,
      lastModified: now,
      changeFrequency: "daily",
      priority: 1.0,
    },
    {
      url: `${baseUrl}/pyq`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: `${baseUrl}/eligibility`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.8,
    },
  ];

  const examRoutes: MetadataRoute.Sitemap = exams.map((exam) => ({
    url: `${baseUrl}/exams/${exam.slug}`,
    lastModified: now,
    changeFrequency: "weekly",
    priority: 0.85,
  }));

  const paperRoutes: MetadataRoute.Sitemap = papers.map((paper) => ({
    url: `${baseUrl}/pyq/${paper.id}`,
    lastModified: now,
    changeFrequency: "monthly",
    priority: 0.7,
  }));

  return [...staticRoutes, ...examRoutes, ...paperRoutes];
}
