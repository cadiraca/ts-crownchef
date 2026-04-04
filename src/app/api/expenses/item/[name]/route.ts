import { prisma } from "@/lib/prisma";
import { NextRequest, NextResponse } from "next/server";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ name: string }> }
) {
  const { name } = await params;
  const decodedName = decodeURIComponent(name);

  const logs = await prisma.foodLog.findMany({
    where: {
      itemName: { contains: decodedName },
      action: "purchase",
    },
    orderBy: { createdAt: "desc" },
  });

  const prices = logs
    .filter((l) => l.price !== null)
    .map((l) => ({
      price: l.price,
      quantity: l.quantity,
      unit: l.unit,
      source: l.source,
      date: l.createdAt,
    }));

  const avgPrice =
    prices.length > 0
      ? prices.reduce((sum, p) => sum + (p.price ?? 0), 0) / prices.length
      : null;

  return NextResponse.json({
    item: decodedName,
    priceHistory: prices,
    averagePrice: avgPrice,
    currency: "COP",
  });
}
