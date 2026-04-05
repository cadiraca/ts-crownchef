import { prisma } from "@/lib/prisma";
import { NextRequest, NextResponse } from "next/server";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ name: string }> }
) {
  const { name } = await params;
  const decodedName = decodeURIComponent(name).toLowerCase();

  const { searchParams } = new URL(request.url);
  const period = searchParams.get("period"); // week | month | year | all

  // Compute date filter
  const now = new Date();
  let startDate: Date | null = null;

  if (period === "week") {
    const day = now.getDay();
    const diff = now.getDate() - day + (day === 0 ? -6 : 1);
    startDate = new Date(now.getFullYear(), now.getMonth(), diff, 0, 0, 0);
  } else if (period === "month" || !period) {
    // Default to current month
    startDate = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0);
  } else if (period === "year") {
    startDate = new Date(now.getFullYear(), 0, 1, 0, 0, 0);
  }
  // period === "all" → no date filter

  const whereClause: Record<string, unknown> = {
    itemName: { contains: decodedName },
    action: "purchase",
  };

  if (startDate) {
    whereClause.createdAt = { gte: startDate };
  }

  const logs = await prisma.foodLog.findMany({
    where: whereClause,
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

  const totalSpent = prices.reduce((sum, p) => sum + (p.price ?? 0), 0);
  const totalQuantity = prices.reduce((sum, p) => sum + p.quantity, 0);
  const avgPrice =
    prices.length > 0 ? totalSpent / prices.length : null;
  const avgPricePerUnit =
    totalQuantity > 0 ? totalSpent / totalQuantity : null;

  return NextResponse.json({
    item: decodedName,
    period: period || "month",
    startDate: startDate?.toISOString().split("T")[0] ?? null,
    purchaseCount: prices.length,
    totalSpent,
    totalQuantity,
    averagePrice: avgPrice,
    averagePricePerUnit: avgPricePerUnit,
    currency: "COP",
    priceHistory: prices,
  });
}
