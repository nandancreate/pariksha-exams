import { expect, test } from "@playwright/test";

test.describe("Core App Routes — Eligibility, PYQ Explorer & Paper Workspace", () => {
  test("/eligibility evaluates Karnataka 2A candidate with zero console/page errors", async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    const pageErrors: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text());
    });
    page.on("pageerror", (err) => pageErrors.push(err.message));

    const res = await page.goto("/eligibility");
    expect(res?.status()).toBe(200);
    await expect(page.locator("h1")).toBeVisible();

    // Open custom DOB popover and select a day
    const dobWrap = page.locator("#dob-picker-wrap");
    await expect(dobWrap).toBeVisible();
    await dobWrap.locator("button").first().click();
    const dayBtn = dobWrap.getByRole("button", { name: /^10$/ }).first();
    await expect(dayBtn).toBeVisible();
    await dayBtn.click();

    await page.getByRole("button", { name: /Calculate Eligibility/i }).click();
    await expect(page.getByText(/eligible/i).first()).toBeVisible();

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });

  test("/pyq lists year-wise papers and opens /pyq/[paperId] in Reader & Mock modes", async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    const pageErrors: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text());
    });
    page.on("pageerror", (err) => pageErrors.push(err.message));

    const pyqRes = await page.goto("/pyq");
    expect(pyqRes?.status()).toBe(200);
    await expect(page.locator("h1")).toBeVisible();

    // Wait for papers to load from /api/pyq and click the first paper link
    const firstPaperLink = page.locator('a[href^="/pyq/"]').first();
    await expect(firstPaperLink).toBeVisible();
    await firstPaperLink.click();

    await page.waitForURL(/\/pyq\/\d+/);
    await expect(page.locator("h1")).toBeVisible();

    // Toggle Mock Mode and submit an attempt
    const mockTab = page.getByRole("button", { name: /Mock/i }).first();
    await mockTab.click();

    const submitBtn = page.getByRole("button", { name: /Submit/i }).first();
    await expect(submitBtn).toBeVisible();
    await submitBtn.click();

    await expect(page.getByText(/Accuracy|Score/i).first()).toBeVisible();

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });

  test("/eligibility, /pyq, /admin, and /exams/kpsc-kas have zero horizontal overflow on mobile (375x812)", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 375, height: 812 });

    for (const route of ["/eligibility", "/pyq", "/admin", "/exams/kpsc-kas"]) {
      await page.goto(route);
      await expect(page.locator("h1")).toBeVisible();
      const overflow = await page.evaluate(() => {
        return (
          document.documentElement.scrollWidth >
          document.documentElement.clientWidth
        );
      });
      expect(overflow, `Horizontal overflow on ${route}`).toBe(false);
    }
  });

  test("/exams/kpsc-kas renders cutoffs, syllabus, PYQ links, and /pyq shows localStorage mock history", async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    const pageErrors: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text());
    });
    page.on("pageerror", (err) => pageErrors.push(err.message));

    const res = await page.goto("/exams/kpsc-kas");
    expect(res?.status()).toBe(200);
    await expect(
      page.getByRole("heading", { name: /KPSC Gazetted Probationers/i })
    ).toBeVisible();
    await expect(page.getByText(/Cutoffs/i).first()).toBeVisible();
    await expect(page.getByText(/Syllabus/i).first()).toBeVisible();

    // Submit a mock on /pyq/[paperId] and verify localStorage history + Best badge on /pyq
    await page.goto("/pyq");
    const firstPaperLink = page.locator('a[href^="/pyq/"]').first();
    await expect(firstPaperLink).toBeVisible();
    await firstPaperLink.click();
    await page.waitForURL(/\/pyq\/\d+/);

    await page.getByRole("button", { name: /Mock/i }).first().click();
    await page.getByRole("button", { name: /Submit/i }).first().click();
    await expect(page.getByText(/Accuracy|Score/i).first()).toBeVisible();

    const storedHistory = await page.evaluate(() =>
      window.localStorage.getItem("pariksha_mock_history_v1")
    );
    expect(storedHistory).toBeTruthy();

    await page.goto("/pyq");
    await expect(page.getByText(/Best:/i).first()).toBeVisible();

    // Switch to By Subject & Mistake Notebook tabs
    await page.getByRole("button", { name: /By Subject/i }).click();
    await expect(page.getByText(/Questions/i).first()).toBeVisible();
    await page.getByRole("button", { name: /Mistake Notebook/i }).click();
    await expect(page.locator("footer")).toBeVisible();

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });

  test("Footer disclaimer and 371(J) HK cadre toggle render on / and /eligibility", async ({
    page,
  }) => {
    await page.goto("/");
    const footer = page.locator("footer");
    await expect(footer).toBeVisible();
    await expect(
      footer.getByText(/Independent educational archive/i)
    ).toBeVisible();

    await page.goto("/eligibility");
    const hkBtn = page.getByRole("button", { name: /371\(J\)|HK/i }).first();
    if (await hkBtn.isVisible()) {
      await hkBtn.click();
    }
    await page.getByRole("button", { name: /Calculate Eligibility/i }).click();
    await expect(page.getByText(/eligible/i).first()).toBeVisible();
  });

  test("/admin renders verification queue and cycle status editor with zero console/page errors", async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    const pageErrors: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text());
    });
    page.on("pageerror", (err) => pageErrors.push(err.message));

    const res = await page.goto("/admin");
    expect(res?.status()).toBe(200);
    await expect(page.locator("h1")).toBeVisible();

    // Switch to Exam Cycle Status Editor tab
    const cyclesTab = page.getByRole("button", {
      name: /Exam Cycle|Cycle Status/i,
    });
    await expect(cyclesTab).toBeVisible();
    await cyclesTab.click();

    await expect(page.getByText(/KPSC/i).first()).toBeVisible();

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });

  test("JSON-LD Event on /exams/kpsc-kas, JSON-LD Quiz on /pyq/1, and mock draft persistence across reload", async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    const pageErrors: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text());
    });
    page.on("pageerror", (err) => pageErrors.push(err.message));

    await page.goto("/exams/kpsc-kas");
    const eventJsonLd = await page
      .locator('script[type="application/ld+json"]')
      .first()
      .textContent();
    expect(eventJsonLd).toBeTruthy();
    const parsedEvent = JSON.parse(eventJsonLd!);
    expect(parsedEvent["@type"]).toBe("Event");
    expect(parsedEvent.organizer?.name).toBe("KPSC");

    await page.goto("/pyq/1?mode=mock");
    const quizJsonLd = await page
      .locator('script[type="application/ld+json"]')
      .first()
      .textContent();
    expect(quizJsonLd).toBeTruthy();
    const parsedQuiz = JSON.parse(quizJsonLd!);
    expect(parsedQuiz["@type"]).toBe("Quiz");
    expect(parsedQuiz.numberOfQuestions).toBeGreaterThan(0);

    // Select option A on Q1, reload, and verify draft is restored
    const optionABtn = page.locator("button", { hasText: /^A\./ }).first();
    await expect(optionABtn).toBeVisible();
    await optionABtn.click();

    const draftBeforeReload = await page.evaluate(() =>
      window.localStorage.getItem("pariksha_mock_draft_1")
    );
    expect(draftBeforeReload).toBeTruthy();

    await page.reload();
    await expect(
      page.locator("button", { hasText: /^A\./ }).first()
    ).toHaveClass(/border-ink/);

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });
});
