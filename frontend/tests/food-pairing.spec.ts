import { expect, test } from "@playwright/test";
import type { CatalogCardItem } from "../src/features/catalog/model/catalog";
import { parsePairingOptions, recommendPairings } from "../src/features/food-pairing/model/pairing";

const sample: CatalogCardItem = { id: 701, name: "음식 테스트 몰트", brand: "테스트", category: "WHISKY", sub_category: "Single Malt", product_code: "TEST", country: "Scotland", volume: 700, alcohol_percent: 40, image_url: "/branding/app-icon-v3.png", lowest_price: 45000, view_count: 0, sweet: 2, smoky: 0.5, fruity: 3, body: 1.5, woody: null, spicy: null, vendors: [{ source: "EMART", current_price: 45000, original_price: 0, discount_percent: 0, product_url: "https://example.com/whisky", crawled_at: new Date().toISOString() }] };
test.beforeEach(async ({ page }) => {
  await page.route("**/api/food-pairings?*", async route => {
    const options = parsePairingOptions(new URL(route.request().url()).searchParams);
    await route.fulfill({ json: recommendPairings([sample], options!, Date.now()) });
  });
});
for (const width of [1440, 390]) test(`음식 검색과 판매처 비교 ${width}px`, async ({ page }) => {
  await page.setViewportSize({ width, height: 900 });
  await page.goto("/pairing");
  await expect(page.getByRole("link", { name: "음식으로 찾기" })).toHaveAttribute("aria-current", "page");
  await page.getByLabel("음식 검색", { exact: true }).fill("사시미");
  await page.getByRole("button", { name: "검색", exact: true }).click();
  await expect(page.getByRole("heading", { name: "회와 어울리는 위스키" })).toBeVisible();
  await expect(page.getByRole("link", { name: sample.name, exact: true })).toBeVisible();
  await page.getByRole("combobox", { name: "피트 취향" }).selectOption("no");
  await expect(page).toHaveURL(/peat=no/);
  await expect(page.getByText("스타일 기반 · 베타", { exact: true })).toBeVisible();
  await page.locator("summary", { hasText: "가격 비교" }).click();
  await expect(page.getByRole("table")).toBeVisible();
  await expect(page.getByRole("link", { name: /이마트에서 음식 테스트 몰트/ })).toHaveAttribute("href", "https://example.com/whisky");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({ path: `test-results/pairing-${width}.png`, fullPage: true });
});
test("조건 URL 복원, 빈 결과, 미등록 음식, 뒤로가기", async ({ page }) => {
  await page.goto("/pairing?food=sashimi&budget=50000&peat=no");
  await expect(page.getByRole("combobox", { name: "예산", exact: true })).toHaveValue("50000");
  await expect(page.getByRole("link", { name: sample.name, exact: true })).toBeVisible();
  await page.getByRole("button", { name: "연어회", exact: true }).click();
  await expect(page).toHaveURL(/food=salmon/);
  await expect(page.getByRole("heading", { name: "연어회와 어울리는 위스키" })).toBeVisible();
  await page.goBack();
  await expect(page.getByRole("heading", { name: "회와 어울리는 위스키" })).toBeVisible();
  await page.getByLabel("음식 검색", { exact: true }).fill("없는음식");
  await page.getByRole("button", { name: "검색", exact: true }).click();
  await expect(page.getByRole("heading", { name: "정확히 일치하는 음식을 찾지 못했어요" })).toBeVisible();
});
test("실패 후 재시도와 0개 결과", async ({ page }) => {
  let requests = 0;
  await page.route("**/api/food-pairings?*", async route => {
    requests++;
    if (requests === 1) return route.fulfill({ status: 503, json: { error: "unavailable" } });
    return route.fulfill({ json: recommendPairings([], parsePairingOptions(new URL(route.request().url()).searchParams)!, Date.now()) });
  });
  await page.goto("/pairing?food=sashimi");
  await page.getByRole("button", { name: "다시 시도", exact: true }).click();
  await expect(page.getByRole("heading", { name: "추천할 수 있는 상품이 없어요" })).toBeVisible();
  await expect(page.getByLabel("음식 검색", { exact: true })).toHaveValue("회");
});
