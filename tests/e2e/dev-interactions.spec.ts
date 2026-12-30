import { expect, test } from "@playwright/test";

test.describe("Live User Interactions (Dev/Prod Parity)", () => {
  test("full user journey across /, /eligibility, /pyq, /pyq/[paperId], and /admin with zero 4xx/5xx or console errors", async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    const pageErrors: string[] = [];
    const badResponses: { url: string; status: number }[] = [];

    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text());
    });
    page.on("pageerror", (err) => pageErrors.push(err.message));
    page.on("response", (res) => {
      if (res.status() >= 400 && !res.url().includes("does-not-exist")) {
        badResponses.push({ url: res.url(), status: res.status() });
      }
    });

    // 1. Home page: Exam Tracker + filters + bookmark + .ics + icon.svg
    await page.goto("/");
    await expect(page.getByRole("link", { name: "PARIKSHA" })).toBeVisible();
    await expect(
      page.getByText("KPSC Gazetted Probationers (KAS)")
    ).toBeVisible();

    const iconRes = await page.request.get("/icon.svg");
    expect(iconRes.status()).toBe(200);

    const icsRes = await page.request.get("/api/exams/kpsc-kas/ics");
    expect(icsRes.status()).toBe(200);

    // 2. Eligibility Checker: submit form with Karnataka 2A
    await page.goto("/eligibility");
    await page.getByRole("button", { name: /Calculate Eligibility/i }).click();
    await expect(page.getByText(/eligible/i).first()).toBeVisible();

    // 3. PYQ Explorer -> Paper Workspace (Reader EN/KN toggle + Mock Mode submit)
    await page.goto("/pyq");
    const firstPaperLink = page.locator('a[href^="/pyq/"]').first();
    await expect(firstPaperLink).toBeVisible();
    await firstPaperLink.click();
    await page.waitForURL(/\/pyq\/\d+/);

    // Toggle EN / KN / Bilingual if buttons exist
    const knBtn = page.getByRole("button", { name: /^KN$/i });
    if (await knBtn.isVisible()) {
      await knBtn.click();
    }
    const bilingualBtn = page.getByRole("button", { name: /Bilingual/i });
    if (await bilingualBtn.isVisible()) {
      await bilingualBtn.click();
    }

    // Switch to Mock Mode, select option A for Q1, and submit
    await page.getByRole("button", { name: /Mock/i }).first().click();
    const optionABtn = page.locator("button", { hasText: /^A\./ }).first();
    if (await optionABtn.isVisible()) {
      await optionABtn.click();
    }
    await page.getByRole("button", { name: /Submit/i }).first().click();
    await expect(page.getByText(/Accuracy|Score/i).first()).toBeVisible();

    // 4. Admin Review Queue: approve question + switch to Cycle Status Editor
    await page.goto("/admin");
    await expect(page.locator("h1")).toBeVisible();
    const approveBtn = page
      .getByRole("button", { name: /Approve & Verify/i })
      .first();
    if (await approveBtn.isVisible()) {
      await approveBtn.click();
      await expect(page.getByText(/verified|approved/i).first()).toBeVisible();
    }

    const cyclesTab = page.getByRole("button", {
      name: /Exam Cycle|Cycle Status/i,
    });
    await cyclesTab.click();
    await expect(page.getByText(/KPSC/i).first()).toBeVisible();

    expect(badResponses).toEqual([]);
    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });
});
