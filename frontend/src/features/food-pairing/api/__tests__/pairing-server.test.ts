import { describe, expect, it, vi, beforeEach } from "vitest";
vi.mock("next/cache", () => ({ unstable_cache: (fn: unknown) => fn }));
vi.mock("../../../catalog/api/catalog-server", () => ({ fetchCatalogPageFromServer: vi.fn() }));
import { loadPairingCatalog } from "../pairing-server";
import { fetchCatalogPageFromServer } from "../../../catalog/api/catalog-server";
import { GET } from "../../../../../app/api/food-pairings/route";

describe("음식 추천 조회 경계", () => {
  beforeEach(() => vi.clearAllMocks());
  it("후속 페이지까지 읽는다", async () => {
    const fetchPage = vi.fn().mockResolvedValueOnce({ items: [{ id: 1 }], hasNext: true }).mockResolvedValueOnce({ items: [{ id: 2 }], hasNext: false });
    expect((await loadPairingCatalog(fetchPage)).map(item => item.id)).toEqual([1, 2]);
    expect(fetchPage).toHaveBeenNthCalledWith(2, 1);
  });
  it("끝없는 조회와 불완전 페이지는 부분 성공하지 않는다", async () => {
    await expect(loadPairingCatalog(vi.fn().mockResolvedValue({ items: [], hasNext: true }))).rejects.toThrow();
    await expect(loadPairingCatalog(vi.fn().mockResolvedValue({ items: [{ id: 1 }], hasNext: true }))).rejects.toThrow(/limit/);
  });
  it("잘못된 요청은 DB를 조회하지 않는다", async () => {
    const res = await GET(new Request("http://localhost/api/food-pairings?food=invalid"));
    expect(res.status).toBe(400); expect(fetchCatalogPageFromServer).not.toHaveBeenCalled();
  });
  it("미등록 검색은 DB 없이 후보를 준다", async () => {
    const res = await GET(new Request("http://localhost/api/food-pairings?q=치"));
    expect(res.status).toBe(200); expect((await res.json()).suggestions.length).toBeGreaterThan(0); expect(fetchCatalogPageFromServer).not.toHaveBeenCalled();
  });
  it("서버 오류의 내부 정보를 공개하지 않는다", async () => {
    vi.mocked(fetchCatalogPageFromServer).mockRejectedValue(new Error("secret database error"));
    const res = await GET(new Request("http://localhost/api/food-pairings?food=sashimi"));
    expect(res.status).toBe(503); expect(await res.text()).not.toContain("secret");
  });
});
