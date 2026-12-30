import { expect, test } from "@playwright/test";

test.describe("Home page — Exam Tracker & Command Palette", () => {
  test("renders Swiss/editorial tracker table, filters, and zero console/page errors", async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    const pageErrors: string[] = [];

    page.on("console", (msg) => {
      if (msg.type() === "error") {
        consoleErrors.push(msg.text());
      }
    });
    page.on("pageerror", (err) => {
      pageErrors.push(err.message);
    });

    const response = await page.goto("/");
    expect(response?.status()).toBe(200);
    await expect(page).toHaveTitle(/PARIKSHA/i);
    await expect(
      page.getByRole("link", { name: "PARIKSHA" })
    ).toBeVisible();

    await expect(page.locator("h1")).toBeVisible();
    await expect(
      page.getByText("KPSC Gazetted Probationers (KAS)")
    ).toBeVisible();
    await expect(
      page.getByText("UPSC Civil Services Examination (CSE)")
    ).toBeVisible();

    const bgColor = await page.evaluate(() => {
      return getComputedStyle(document.body).backgroundColor;
    });
    expect(bgColor).toBe("rgb(247, 246, 242)");

    // Theme toggle: Light (#F7F6F2) -> Dark (#0E0E0D) -> Light
    const themeBtn = page.getByRole("button", {
      name: /Switch Light or Dark theme/i,
    });
    await expect(themeBtn).toBeVisible();
    await themeBtn.click();
    await expect(page.locator("html")).toHaveClass(/dark/);
    const darkBg = await page.evaluate(() => {
      return getComputedStyle(document.body).backgroundColor;
    });
    expect(darkBg).toBe("rgb(14, 14, 13)");
    await themeBtn.click();
    await expect(page.locator("html")).not.toHaveClass(/dark/);

    // Exam Schedule Calendar: toggle, month prev/next, click a date
    const calToggle = page.locator("#btn-toggle-calendar");
    await expect(calToggle).toBeVisible();
    await calToggle.click();
    await expect(page.locator("#tracker-calendar-panel")).toHaveCount(0);
    await calToggle.click();
    const calPanel = page.locator("#tracker-calendar-panel");
    await expect(calPanel).toBeVisible();
    await calPanel.getByRole("button", { name: /Next month/i }).click();
    await calPanel.getByRole("button", { name: /Previous month/i }).click();

    // Digitized Specimens Showcase & Lightbox Modal
    await page.getByText("PLATE 01").first().click();
    const modal = page.locator("#specimen-modal");
    await expect(modal).toBeVisible();
    await page.locator("#spec-zoom-btn").click();
    await modal.getByTitle("Next plate").click();
    await expect(modal.getByText("PLATE 02")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(modal).toHaveCount(0);

    // Filter by Karnataka
    const kaFilter = page.getByRole("button", { name: /^Karnataka$/i });
    if (await kaFilter.isVisible()) {
      await kaFilter.click();
      await expect(
        page.getByText("KPSC Gazetted Probationers (KAS)")
      ).toBeVisible();
      await expect(
        page.getByText("UPSC Civil Services Examination (CSE)")
      ).toHaveCount(0);
    }

    // Open Command Palette via Ctrl+K
    await page.keyboard.press("Control+k");
    const dialog = page.getByRole("dialog", { name: "Global Search" });
    await expect(dialog).toBeVisible();
    const paletteInput = dialog.getByPlaceholder(/Jump to exam/i);
    await expect(paletteInput).toBeVisible();
    await paletteInput.fill("KPSC");
    await expect(dialog.getByText(/KPSC/i).first()).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(dialog).toHaveCount(0);

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });

  test("renders cleanly on mobile viewport without horizontal overflow", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto("/");

    await expect(page.locator("h1")).toBeVisible();

    const hasHorizontalOverflow = await page.evaluate(() => {
      return (
        document.documentElement.scrollWidth >
        document.documentElement.clientWidth
      );
    });
    expect(hasHorizontalOverflow).toBe(false);
  });
});
