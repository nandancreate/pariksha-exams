import { expect, test } from "@playwright/test";

test.describe("API Routes — Seed Fallback Integration", () => {
  test("GET /api/exams filters by level and board", async ({ request }) => {
    const res = await request.get("/api/exams?level=STATE_KA&board=KPSC");
    expect(res.status()).toBe(200);
    expect(res.headers()["cache-control"]).toContain("s-maxage=300");
    const body = await res.json();
    expect(body.source).toBe("seed");
    expect(body.total).toBeGreaterThanOrEqual(3);
    expect(
      body.exams.every(
        (e: { level: string; board: string }) =>
          e.level === "STATE_KA" && e.board === "KPSC"
      )
    ).toBe(true);
  });

  test("GET /api/exams/[slug]/ics returns text/calendar and 404 for unknown slug", async ({
    request,
  }) => {
    const res = await request.get("/api/exams/kpsc-kas/ics");
    expect(res.status()).toBe(200);
    expect(res.headers()["content-type"]).toContain("text/calendar");
    const text = await res.text();
    expect(text).toContain("BEGIN:VCALENDAR");
    expect(text).toContain("END:VCALENDAR");

    const notFound = await request.get("/api/exams/does-not-exist/ics");
    expect(notFound.status()).toBe(404);
  });

  test("POST /api/eligibility evaluates Karnataka & Central rules", async ({
    request,
  }) => {
    const res = await request.post("/api/eligibility", {
      data: {
        examSlug: "kpsc-kas",
        category: "2A",
        dateOfBirth: "1995-05-10",
        education: "GRADUATE",
      },
    });
    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(body.summary.totalChecked).toBe(1);
    expect(body.summary.eligibleCount).toBe(1);
    expect(body.results[0].eligible).toBe(true);
  });

  test("GET /api/pyq, GET /api/pyq/[paperId], and POST /api/mock/submit work end-to-end", async ({
    request,
  }) => {
    const listRes = await request.get("/api/pyq");
    expect(listRes.status()).toBe(200);
    const listBody = await listRes.json();
    expect(listBody.total).toBeGreaterThan(0);

    const firstPaperId = listBody.papers[0].id as number;
    const detailRes = await request.get(`/api/pyq/${firstPaperId}`);
    expect(detailRes.status()).toBe(200);
    const detailBody = await detailRes.json();
    expect(detailBody.questions.length).toBeGreaterThan(0);

    const submitRes = await request.post("/api/mock/submit", {
      data: {
        paperId: firstPaperId,
        answers: { [String(detailBody.questions[0].id)]: "A" },
        timeTakenSeconds: 45,
      },
    });
    expect(submitRes.status()).toBe(200);
    const submitBody = await submitRes.json();
    expect(submitBody.paperId).toBe(firstPaperId);
    expect(submitBody.totalQuestions).toBe(detailBody.questions.length);
  });

  test("GET /api/search returns matching exams and questions", async ({
    request,
  }) => {
    const res = await request.get("/api/search?q=Karnataka");
    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(body.exams.length + body.questions.length).toBeGreaterThan(0);
  });

  test("GET & PATCH /api/admin/review loads queue and persists in-memory updates", async ({
    request,
  }) => {
    const getRes = await request.get("/api/admin/review");
    expect(getRes.status()).toBe(200);
    const initial = await getRes.json();
    expect(initial.unverifiedQuestions.length).toBeGreaterThanOrEqual(2);
    expect(initial.cycles.length).toBeGreaterThan(0);

    const targetQ = initial.unverifiedQuestions[0];
    const patchQ = await request.patch("/api/admin/review", {
      data: {
        type: "question",
        id: targetQ.id,
        verified: true,
      },
    });
    expect(patchQ.status()).toBe(200);
    const patchQBody = await patchQ.json();
    expect(patchQBody.ok).toBe(true);
    expect(patchQBody.question.verified).toBe(true);

    const targetCycle = initial.cycles[0];
    const patchC = await request.patch("/api/admin/review", {
      data: {
        type: "cycle",
        id: targetCycle.id,
        status: "Admit Card",
      },
    });
    expect(patchC.status()).toBe(200);
    const patchCBody = await patchC.json();
    expect(patchCBody.ok).toBe(true);
    expect(patchCBody.cycle.status).toBe("Admit Card");
  });

  test("GET /sitemap.xml and /robots.txt return valid SEO responses", async ({
    request,
  }) => {
    const sitemapRes = await request.get("/sitemap.xml");
    expect(sitemapRes.status()).toBe(200);
    const sitemapXml = await sitemapRes.text();
    expect(sitemapXml).toContain("<urlset");
    expect(sitemapXml).toContain("/pyq");
    expect(sitemapXml).toContain("/eligibility");
    expect(sitemapXml).toContain("/exams/kpsc-kas");

    const robotsRes = await request.get("/robots.txt");
    expect(robotsRes.status()).toBe(200);
    const robotsTxt = await robotsRes.text();
    expect(robotsTxt).toMatch(/User-Agent:/i);
    expect(robotsTxt).toMatch(/Sitemap:/i);
  });

  test("GET /api/exams/[slug] and GET /api/feed.xml return exam detail + RSS 2.0 feed", async ({
    request,
  }) => {
    const detailRes = await request.get("/api/exams/kpsc-kas");
    expect(detailRes.status()).toBe(200);
    expect(detailRes.headers()["cache-control"]).toContain("s-maxage=300");
    const detailBody = await detailRes.json();
    expect(detailBody.exam.slug).toBe("kpsc-kas");
    expect(detailBody.reference).toBeTruthy();
    expect(detailBody.reference.cutoffs.length).toBeGreaterThan(0);
    expect(detailBody.reference.syllabus.length).toBeGreaterThan(0);

    const notFound = await request.get("/api/exams/does-not-exist");
    expect(notFound.status()).toBe(404);

    const feedRes = await request.get("/api/feed.xml");
    expect(feedRes.status()).toBe(200);
    expect(feedRes.headers()["content-type"]).toContain("application/rss+xml");
    expect(feedRes.headers()["cache-control"]).toContain("s-maxage=300");
    const rssXml = await feedRes.text();
    expect(rssXml).toContain("<rss");
    expect(rssXml).toContain("<channel>");
    expect(rssXml).toContain("<item>");
  });

  test("GET /api/pyq/subjects, POST /api/questions/report, and POST /api/eligibility 371(J) cadre work", async ({
    request,
  }) => {
    const subjRes = await request.get("/api/pyq/subjects");
    expect(subjRes.status()).toBe(200);
    expect(subjRes.headers()["cache-control"]).toContain("s-maxage=300");
    const subjBody = await subjRes.json();
    expect(subjBody.totalSubjects).toBeGreaterThan(0);
    expect(subjBody.subjects[0].questions.length).toBeGreaterThan(0);

    const firstQId = subjBody.subjects[0].questions[0].id as number;
    const reportRes = await request.post("/api/questions/report", {
      data: { questionId: firstQId, reason: "Answer key option mismatch check" },
    });
    expect(reportRes.status()).toBe(200);
    const reportBody = await reportRes.json();
    expect(reportBody.ok).toBe(true);
    expect(reportBody.questionId).toBe(firstQId);

    const eligRes = await request.post("/api/eligibility", {
      data: {
        examSlug: "kpsc-kas",
        category: "2A",
        cadre: "HK",
        dateOfBirth: "1995-05-10",
        education: "GRADUATE",
      },
    });
    expect(eligRes.status()).toBe(200);
    const eligBody = await eligRes.json();
    expect(eligBody.results[0].cadreNote).toBeTruthy();
  });

  test("API stress test: malformed payloads & boundary params return clean 400/404 without 500", async ({
    request,
  }) => {
    const badPaper = await request.get("/api/pyq/not-a-number");
    expect(badPaper.status()).toBe(400);

    const missingPaper = await request.get("/api/pyq/999999");
    expect(missingPaper.status()).toBe(404);

    const badMock = await request.post("/api/mock/submit", {
      data: { paperId: -1, answers: [] },
    });
    expect(badMock.status()).toBe(400);

    const missingMockPaper = await request.post("/api/mock/submit", {
      data: { paperId: 999999, answers: {} },
    });
    expect(missingMockPaper.status()).toBe(404);

    const badElig = await request.post("/api/eligibility", {
      data: { category: "INVALID", dateOfBirth: "not-a-date", education: "NONE" },
    });
    expect(badElig.status()).toBe(400);

    const badReport = await request.post("/api/questions/report", {
      data: { questionId: 1, reason: "ab" },
    });
    expect(badReport.status()).toBe(400);

    const badAdmin = await request.patch("/api/admin/review", {
      data: { type: "unknown", id: 1 },
    });
    expect(badAdmin.status()).toBe(400);

    const badCycleUrl = await request.patch("/api/admin/review", {
      data: {
        type: "cycle",
        id: 1,
        notificationPdfUrl: "javascript:alert(1)",
      },
    });
    expect(badCycleUrl.status()).toBe(400);

    const oversizedAnswers: Record<string, string> = {};
    for (let i = 1; i <= 501; i++) {
      oversizedAnswers[String(i)] = "A";
    }
    const oversizedMock = await request.post("/api/mock/submit", {
      data: { paperId: 1, answers: oversizedAnswers },
    });
    expect(oversizedMock.status()).toBe(400);

    const manifestRes = await request.get("/manifest.webmanifest");
    expect(manifestRes.status()).toBe(200);
    const manifestJson = await manifestRes.json();
    expect(manifestJson.short_name).toBe("PARIKSHA");
    expect(manifestJson.background_color).toBe("#F7F6F2");

    const swRes = await request.get("/sw.js");
    expect(swRes.status()).toBe(200);
    const swText = await swRes.text();
    expect(swText).toContain("pariksha-offline-v1");
  });
});
