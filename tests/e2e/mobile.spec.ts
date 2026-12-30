import { expect, test, type Locator, type Page } from "@playwright/test";

const MOBILE_VIEWPORTS = [
  { name: "iPhone SE / Mini (375x812)", width: 375, height: 812 },
  { name: "iPhone 14 (390x844)", width: 390, height: 844 },
] as const;

async function assertNoHorizontalOverflow(page: Page, contextLabel: string) {
  const result = await page.evaluate(() => {
    const doc = document.documentElement;
    const body = document.body;
    return {
      docScrollWidth: doc.scrollWidth,
      docClientWidth: doc.clientWidth,
      bodyScrollWidth: body.scrollWidth,
      bodyClientWidth: body.clientWidth,
    };
  });
  expect(
    result.docScrollWidth,
    `Document horizontal overflow on ${contextLabel}: scrollWidth=${result.docScrollWidth} > clientWidth=${result.docClientWidth}`
  ).toBeLessThanOrEqual(result.docClientWidth);
  expect(
    result.bodyScrollWidth,
    `Body horizontal overflow on ${contextLabel}: scrollWidth=${result.bodyScrollWidth} > clientWidth=${result.bodyClientWidth}`
  ).toBeLessThanOrEqual(result.bodyClientWidth);
}

async function assertFitsInViewport(
  locator: Locator,
  viewportWidth: number,
  label: string
) {
  const box = await locator.boundingBox();
  expect(box, `${label} should have a bounding box`).not.toBeNull();
  if (!box) return;
  expect(
    box.x,
    `${label} left edge (${box.x}) should be >= 0`
  ).toBeGreaterThanOrEqual(-1);
  expect(
    box.x + box.width,
    `${label} right edge (${box.x + box.width}) should be <= viewportWidth (${viewportWidth})`
  ).toBeLessThanOrEqual(viewportWidth + 1);
}

for (const vp of MOBILE_VIEWPORTS) {
  test.describe(`Mobile Viewport ${vp.name}`, () => {
    test.use({ viewport: { width: vp.width, height: vp.height }, hasTouch: true });

    test("Home: mobile nav, theme toggle, command palette, filters, calendar, and specimen lightbox", async ({
      page,
    }) => {
      const consoleErrors: string[] = [];
      const pageErrors: string[] = [];
      page.on("console", (msg) => {
        if (msg.type() === "error") consoleErrors.push(msg.text());
      });
      page.on("pageerror", (err) => pageErrors.push(err.message));

      await page.goto("/");
      await assertNoHorizontalOverflow(page, `/ (${vp.name})`);

      // Mobile nav links should be visible and clickable
      const mobileNav = page.locator("header nav.md\\:hidden");
      await expect(mobileNav).toBeVisible();
      for (const label of ["Tracker", "PYQ Archive", "Eligibility", "Review Queue"]) {
        const link = mobileNav.getByRole("link", { name: new RegExp(label, "i") });
        await expect(link).toBeVisible();
      }

      // Theme toggle
      const themeBtn = page.getByRole("button", { name: /Switch Light or Dark theme/i });
      await themeBtn.click();
      await expect(page.locator("html")).toHaveClass(/dark/);
      await themeBtn.click();
      await expect(page.locator("html")).not.toHaveClass(/dark/);

      // Search palette via button click (no physical keyboard on phone)
      const searchBtn = page.getByRole("button", { name: /Open search palette/i });
      await searchBtn.click();
      const searchDialog = page.getByRole("dialog", { name: "Global Search" });
      await expect(searchDialog).toBeVisible();
      await assertFitsInViewport(searchDialog.locator("> div"), vp.width, "CommandPalette dialog");
      await searchDialog.getByPlaceholder(/Jump to exam/i).fill("KPSC");
      await expect(searchDialog.getByText(/KPSC/i).first()).toBeVisible();
      await searchDialog.getByRole("button", { name: "ESC" }).click();
      await expect(searchDialog).toHaveCount(0);

      // Filters & save star
      const searchInput = page.getByPlaceholder(/Filter exam or board/i);
      await assertFitsInViewport(searchInput, vp.width, "Home filter search input");
      await page.getByRole("button", { name: /^Karnataka$/i }).click();
      await expect(page.getByText("KPSC Gazetted Probationers (KAS)")).toBeVisible();
      await page.getByRole("button", { name: /^All$/i }).click();

      const firstSaveBtn = page.getByRole("button", { name: /Save KPSC/i }).first();
      await firstSaveBtn.click();
      await expect(page.getByRole("button", { name: /Saved \[1\]/i })).toBeVisible();
      await page.getByRole("button", { name: /Saved \[1\]/i }).click();
      await expect(page.getByText("KPSC Gazetted Probationers (KAS)")).toBeVisible();
      await page.getByRole("button", { name: /Saved \[1\]/i }).click();

      // Calendar toggle, prev/next, date click
      const calPanel = page.locator("#tracker-calendar-panel");
      await expect(calPanel).toBeVisible();
      await assertFitsInViewport(calPanel, vp.width, "Calendar panel");
      await calPanel.getByRole("button", { name: /Next month/i }).click();
      await calPanel.getByRole("button", { name: /Previous month/i }).click();
      await calPanel.locator("#cal-grid button", { hasText: /^15$/ }).click();
      await expect(calPanel.locator("#cal-selected-label")).toContainText("15");

      await page.locator("#btn-toggle-calendar").click();
      await expect(calPanel).toHaveCount(0);
      await page.locator("#btn-toggle-calendar").click();
      await expect(calPanel).toBeVisible();

      // Specimen lightbox modal — check header, buttons, and zoom fit inside mobile viewport
      await page.getByText("PLATE 01").first().click();
      const modal = page.locator("#specimen-modal");
      await expect(modal).toBeVisible();
      const modalCard = modal.locator("> div");
      await assertFitsInViewport(modalCard, vp.width, "Specimen modal card");
      await assertFitsInViewport(page.locator("#spec-zoom-btn"), vp.width, "Specimen zoom button");
      await assertFitsInViewport(modal.getByTitle("Next plate"), vp.width, "Specimen next button");
      await assertFitsInViewport(modal.getByRole("button", { name: "ESC" }), vp.width, "Specimen close button");
      await assertNoHorizontalOverflow(page, `/ specimen modal (${vp.name})`);

      // Verify modal title and zoom button do not overlap
      const titleBox = await page.locator("#spec-modal-title").boundingBox();
      const zoomBox = await page.locator("#spec-zoom-btn").boundingBox();
      expect(titleBox).not.toBeNull();
      expect(zoomBox).not.toBeNull();
      if (titleBox && zoomBox) {
        const overlapsHoriz = titleBox.x + titleBox.width > zoomBox.x + 1 && zoomBox.x + zoomBox.width > titleBox.x + 1;
        const overlapsVert = titleBox.y + titleBox.height > zoomBox.y + 1 && zoomBox.y + zoomBox.height > titleBox.y + 1;
        expect(overlapsHoriz && overlapsVert, "Specimen modal title should not overlap zoom button").toBe(false);
      }

      await page.locator("#spec-zoom-btn").click();
      // Verify zoomed canvas is not clipped on the left edge
      const canvasScrollOk = await page.evaluate(() => {
        const canvas = document.getElementById("spec-modal-canvas");
        const container = canvas?.parentElement;
        if (!canvas || !container) return false;
        const cRect = canvas.getBoundingClientRect();
        const pRect = container.getBoundingClientRect();
        return cRect.left >= pRect.left - 1;
      });
      expect(canvasScrollOk, "Zoomed specimen canvas should not clip left edge").toBe(true);

      await modal.getByTitle("Next plate").click();
      await expect(modal.getByText("PLATE 02")).toBeVisible();
      await modal.getByRole("button", { name: "ESC" }).click();
      await expect(modal).toHaveCount(0);

      expect(consoleErrors).toEqual([]);
      expect(pageErrors).toEqual([]);
    });

    test("/eligibility: DOB popover, 371(J) cadre, Central switch, and calculation", async ({
      page,
    }) => {
      const consoleErrors: string[] = [];
      const pageErrors: string[] = [];
      page.on("console", (msg) => {
        if (msg.type() === "error") consoleErrors.push(msg.text());
      });
      page.on("pageerror", (err) => pageErrors.push(err.message));

      await page.goto("/eligibility");
      await assertNoHorizontalOverflow(page, `/eligibility (${vp.name})`);

      // Toggle 371(J) HK cadre
      await page.getByRole("button", { name: /HK \(371J Kalyana\)/i }).click();

      // Open DOB popover and verify it fits inside viewport
      await page.locator("#dob-trigger").click();
      const dobPopover = page.locator("#dob-popover");
      await expect(dobPopover).toBeVisible();
      await assertFitsInViewport(dobPopover, vp.width, "DOB popover");
      await assertNoHorizontalOverflow(page, `/eligibility DOB popover (${vp.name})`);

      // Test month/year selects and prev/next buttons inside DOB popover
      await dobPopover.getByRole("button", { name: /Previous DOB month/i }).click();
      await dobPopover.getByRole("button", { name: /Next DOB month/i }).click();
      await dobPopover.locator("#dob-year-sel").selectOption("1997");
      await dobPopover.locator("#dob-month-sel").selectOption("5");
      await dobPopover.getByRole("button", { name: /^10$/ }).first().click();
      await expect(dobPopover).toHaveCount(0);

      // Toggle Rural / Kannada Medium Quota checkbox
      await page.getByLabel(/Rural \/ Kannada Medium Quota/i).check();

      await page.getByRole("button", { name: /Calculate Eligibility/i }).click();
      await expect(page.getByText(/eligible/i).first()).toBeVisible();
      await assertNoHorizontalOverflow(page, `/eligibility results (${vp.name})`);

      // Switch to Central Govt and recalculate
      await page.getByRole("button", { name: /Central Govt/i }).click();
      await page.getByRole("button", { name: /Calculate Eligibility/i }).click();
      await expect(page.getByText(/UPSC|SSC/i).first()).toBeVisible();
      await assertNoHorizontalOverflow(page, `/eligibility central results (${vp.name})`);

      expect(consoleErrors).toEqual([]);
      expect(pageErrors).toEqual([]);
    });

    test("/pyq and /pyq/[paperId]: tabs, filters, reader mode, bilingual toggle, report, and CBT mock mode", async ({
      page,
    }) => {
      const consoleErrors: string[] = [];
      const pageErrors: string[] = [];
      page.on("console", (msg) => {
        if (msg.type() === "error") consoleErrors.push(msg.text());
      });
      page.on("pageerror", (err) => pageErrors.push(err.message));

      await page.goto("/pyq");
      await assertNoHorizontalOverflow(page, `/pyq (${vp.name})`);

      // Verify /pyq filter selects fit within mobile viewport
      const examFilterSel = page.getByLabel("Filter by exam");
      const langFilterSel = page.getByLabel("Filter by language");
      await expect(examFilterSel).toBeVisible();
      await assertFitsInViewport(examFilterSel, vp.width, "/pyq Exam filter select");
      await assertFitsInViewport(langFilterSel, vp.width, "/pyq Language filter select");

      // Test /pyq level & language filters
      await page.getByRole("button", { name: /^Karnataka$/i }).click();
      await expect(page.locator("section a", { hasText: /KPSC|KEA|KSP/i }).first()).toBeVisible();
      await page.getByRole("button", { name: /^All$/i }).click();
      await langFilterSel.selectOption("bilingual");
      await langFilterSel.selectOption("ALL");

      // Switch tabs: By Subject -> filter pill -> Mistake Notebook -> By Year
      await page.getByRole("button", { name: /By Subject/i }).click();
      await expect(page.getByText(/Questions/i).first()).toBeVisible();
      await assertNoHorizontalOverflow(page, `/pyq By Subject (${vp.name})`);

      const subjectPills = page.locator("button", { hasText: /\(\d+\)/ });
      if ((await subjectPills.count()) > 0) {
        await subjectPills.first().click();
        await assertNoHorizontalOverflow(page, `/pyq By Subject filtered (${vp.name})`);
      }

      await page.getByRole("button", { name: /Mistake Notebook/i }).click();
      await assertNoHorizontalOverflow(page, `/pyq Mistake Notebook (${vp.name})`);

      await page.getByRole("button", { name: /By Year/i }).click();
      const firstPaperLink = page.locator('a[href^="/pyq/"]').first();
      await expect(firstPaperLink).toBeVisible();
      await firstPaperLink.click();

      await page.waitForURL(/\/pyq\/\d+/);
      await assertNoHorizontalOverflow(page, `/pyq/[paperId] reader (${vp.name})`);

      // Reader Mode: Reveal All Answers -> Hide All Answers
      await page.getByRole("button", { name: /Reveal All Answers/i }).click();
      await expect(page.getByRole("button", { name: /Hide All Answers/i })).toBeVisible();
      await page.getByRole("button", { name: /Hide All Answers/i }).click();

      // Check Reader Mode question header buttons fit within viewport and card
      const firstArticle = page.locator("article").first();
      await expect(firstArticle).toBeVisible();
      const articleBox = await firstArticle.boundingBox();
      const showKeyBtn = firstArticle.getByRole("button", { name: /Show Key/i });
      const showKeyBox = await showKeyBtn.boundingBox();
      await assertFitsInViewport(showKeyBtn, vp.width, "Reader Show Key button");
      if (articleBox && showKeyBox) {
        expect(
          showKeyBox.x + showKeyBox.width,
          "Show Key button should fit inside article card"
        ).toBeLessThanOrEqual(articleBox.x + articleBox.width + 1);
      }
      await showKeyBtn.click();
      await expect(firstArticle.getByText(/Official Answer:/i)).toBeVisible();

      // Bookmark & Report Issue (including Submit Report)
      await firstArticle.getByRole("button", { name: /Bookmark/i }).click();
      await expect(firstArticle.getByRole("button", { name: /Saved/i })).toBeVisible();
      await firstArticle.getByRole("button", { name: /Report Issue/i }).click();
      const reportInput = firstArticle.getByPlaceholder(/Describe typo/i);
      await expect(reportInput).toBeVisible();
      await assertFitsInViewport(reportInput, vp.width, "Report Issue input");
      await reportInput.fill("Mobile E2E typo check");
      await firstArticle.getByRole("button", { name: /Submit Report/i }).click();
      await assertNoHorizontalOverflow(page, `/pyq/[paperId] report (${vp.name})`);

      // Language toggle if present
      const knBtn = page.getByRole("button", { name: "ಕನ್ನಡ" });
      if (await knBtn.isVisible()) {
        await knBtn.click();
        await page.getByRole("button", { name: "EN + KN" }).click();
      }

      // Switch to Mock Mode
      await page.getByRole("button", { name: /Mock Mode/i }).click();
      await assertNoHorizontalOverflow(page, `/pyq/[paperId] mock (${vp.name})`);

      // Select option A, Clear, re-select A, Mark, Pause/Resume, Next, Palette jump, Prev, Submit
      await page.locator("button", { hasText: /^A\./ }).first().click();
      await page.getByRole("button", { name: /^Clear$/i }).click();
      await page.locator("button", { hasText: /^A\./ }).first().click();
      await page.getByRole("button", { name: /^Mark$/i }).click();
      await expect(page.getByRole("button", { name: /^Marked$/i })).toBeVisible();
      await page.getByRole("button", { name: /Pause/i }).click();
      await expect(page.getByRole("button", { name: /Resume/i })).toBeVisible();

      const nextBtn = page.getByRole("button", { name: /NEXT →/i });
      if (await nextBtn.isEnabled()) {
        await nextBtn.click();
        const prevBtn = page.getByRole("button", { name: /← PREV/i });
        await expect(prevBtn).toBeEnabled();
        await prevBtn.click();
      }

      // Jump via Question Palette if >1 question
      const paletteBtn2 = page.locator("aside button", { hasText: /^02$/ });
      if (await paletteBtn2.isVisible()) {
        await paletteBtn2.click();
        await expect(page.getByText(/Q 02 \//)).toBeVisible();
      }

      await page.getByRole("button", { name: /Submit Mock Test/i }).click();
      await expect(page.getByText(/Final Score/i)).toBeVisible();
      await assertNoHorizontalOverflow(page, `/pyq/[paperId] mock result (${vp.name})`);

      // Retake Mock & verify it resets
      await page.getByRole("button", { name: /Retake Mock/i }).click();
      await expect(page.getByRole("button", { name: /Submit Mock Test/i })).toBeVisible();
      await assertNoHorizontalOverflow(page, `/pyq/[paperId] retake (${vp.name})`);

      // Verify bookmarked item appears in /pyq Mistake Notebook and can be removed
      await page.goto("/pyq");
      await page.getByRole("button", { name: /Mistake Notebook/i }).click();
      const removeBtn = page.getByRole("button", { name: /^Remove$/i }).first();
      await expect(removeBtn).toBeVisible();
      await removeBtn.click();
      await assertNoHorizontalOverflow(page, `/pyq Mistake Notebook after remove (${vp.name})`);

      expect(consoleErrors).toEqual([]);
      expect(pageErrors).toEqual([]);
    });

    test("/exams/kpsc-kas and /admin: all tables, tabs, and controls on mobile", async ({
      page,
    }) => {
      const consoleErrors: string[] = [];
      const pageErrors: string[] = [];
      page.on("console", (msg) => {
        if (msg.type() === "error") consoleErrors.push(msg.text());
      });
      page.on("pageerror", (err) => pageErrors.push(err.message));

      await page.goto("/exams/kpsc-kas");
      await expect(page.locator("h1")).toBeVisible();
      await expect(page.getByText(/Recruitment Lifecycle Cycles/i)).toBeVisible();
      await expect(page.getByText(/Exam Pattern/i)).toBeVisible();
      await expect(page.getByText(/Category-Wise Cutoffs/i)).toBeVisible();
      await expect(page.getByRole("link", { name: /Download \.ics/i })).toBeVisible();
      await expect(page.getByRole("link", { name: /Practice PYQs/i })).toBeVisible();
      await assertNoHorizontalOverflow(page, `/exams/kpsc-kas (${vp.name})`);

      await page.goto("/admin");
      await expect(page.locator("h1")).toBeVisible();
      await assertNoHorizontalOverflow(page, `/admin queue (${vp.name})`);

      await page.getByRole("button", { name: /Admin Secret/i }).click();
      await expect(page.locator("#admin-secret-input")).toBeVisible();
      await assertFitsInViewport(page.locator("#admin-secret-input"), vp.width, "Admin secret input");
      await page.getByRole("button", { name: /Unlock & Reload/i }).click();

      await page.locator("#admin-tab-cycles").click();
      await expect(page.getByText(/KPSC/i).first()).toBeVisible();
      await assertNoHorizontalOverflow(page, `/admin cycles (${vp.name})`);

      expect(consoleErrors).toEqual([]);
      expect(pageErrors).toEqual([]);
    });
  });
}
