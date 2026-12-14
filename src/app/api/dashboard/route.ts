import { NextResponse } from "next/server";
import { getDashboard } from "@/lib/data";

export const revalidate = 300;

// Slim coin list used by the wallet page to score a user's holdings by mint address.
export async function GET() {
  const d = await getDashboard();
  return NextResponse.json({
    updatedAt: d.updatedAt,
    coins: d.coins.map((c) => ({
      id: c.id,
      symbol: c.symbol,
      name: c.name,
      image: c.image,
      mint: c.mint,
      price: c.price,
      meter: c.meter,
      driver: c.driver,
      why: c.why,
      change24h: c.change24h,
    })),
  });
}
