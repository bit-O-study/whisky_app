import "server-only";
import { unstable_cache } from "next/cache";
import { fetchCatalogPageFromServer } from "../../catalog/api/catalog-server";
import type { CatalogCardItem, CatalogPage } from "../../catalog/model/catalog";
import { RULE_VERSION } from "../model/foods";

export async function loadPairingCatalog(fetchPage: (page: number) => Promise<CatalogPage>): Promise<CatalogCardItem[]> {
  const items = new Map<number, CatalogCardItem>();
  for (let page = 0; page < 50; page++) {
    const result = await fetchPage(page);
    for (const item of result.items) items.set(item.id, item);
    if (!result.hasNext) return [...items.values()];
    if (!result.items.length) throw new Error("Incomplete catalog page");
  }
  throw new Error("Pairing catalog exceeded page limit");
}
export const getPairingCatalog = unstable_cache(
  () => loadPairingCatalog(page => fetchCatalogPageFromServer({ page, size: 100 })),
  ["food-pairing-catalog", RULE_VERSION],
  { revalidate: 300, tags: ["food-pairing-catalog"] },
);
