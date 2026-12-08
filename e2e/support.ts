import { test as base, expect, type Page } from "@playwright/test";

// Every test starts from the seed data of its brand.
export const test = base.extend<{ resetData: void }>({
  resetData: [
    async ({ request }, use) => {
      const response = await request.post("/api/__mock/reset");
      expect(response.ok()).toBe(true);
      await use();
    },
    { auto: true },
  ],
});

export { expect };

/**
 * Opens the console as another member of the demo organization.
 * The user ids are listed in README.md, "Demo users". Call before `page.goto`.
 */
export async function signInAs(page: Page, userId: string): Promise<void> {
  await page.addInitScript((id) => window.localStorage.setItem("demo-user", id), userId);
}

/** Rows of the keys table without the header row. */
export function keyRows(page: Page) {
  return page.locator("tbody tr");
}
