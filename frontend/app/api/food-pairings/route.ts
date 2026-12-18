import { NextResponse } from "next/server";
import { getPairingCatalog } from "../../../src/features/food-pairing/api/pairing-server";
import { parsePairingOptions, recommendPairings } from "../../../src/features/food-pairing/model/pairing";
import { resolveFood } from "../../../src/features/food-pairing/model/foods";

export const dynamic = "force-dynamic";
export async function GET(request: Request) {
  const options = parsePairingOptions(new URL(request.url).searchParams);
  const headers = { "Cache-Control": "no-store" };
  if (!options) return NextResponse.json({ error: "음식과 검색 조건을 확인해주세요." }, { status: 400, headers });
  try {
    const needsCatalog = Boolean(options.food || resolveFood(options.q));
    const items = needsCatalog ? await getPairingCatalog() : [];
    return NextResponse.json(recommendPairings(items, options, Date.now()), { headers });
  } catch {
    return NextResponse.json({ error: "추천을 불러오지 못했어요. 잠시 후 다시 시도해주세요." }, { status: 503, headers });
  }
}
