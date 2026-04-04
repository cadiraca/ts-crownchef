import { prisma } from "@/lib/prisma";
import { NextRequest, NextResponse } from "next/server";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const period = searchParams.get("period") ?? "month"; // week | month

  const now = new Date();
  let startDate: Date;

  if (period === "week") {
    const day = now.getDay();
    const diff = now.getDate() - day + (day === 0 ? -6 : 1);
    startDate = new Date(now.getFullYear(), now.getMonth(), diff, 0, 0, 0);
  } else {
    startDate = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0);
  }

  const purchases = await prisma.purchase.findMany({
    where: { date: { gte: startDate } },
    orderBy: { date: "desc" },
  });

  const totalSpent = purchases.reduce((sum, p) => sum + p.totalAmount, 0);
  const purchaseCount = purchases.length;

  // Category breakdown from FoodLog
  const foodLogs = await prisma.foodLog.findMany({
    where: {
      action: "purchase",
      createdAt: { gte: startDate },
      price: { not: null },
    },
  });

  // Group by item to get category spending
  const itemSpending: Record<string, number> = {};
  for (const log of foodLogs) {
    const key = log.itemName;
    itemSpending[key] = (itemSpending[key] ?? 0) + (log.price ?? 0);
  }

  return NextResponse.json({
    period,
    startDate: startDate.toISOString().split("T")[0],
    totalSpent,
    currency: "COP",
    purchaseCount,
    purchases: purchases.map((p) => ({
      ...p,
      items: JSON.parse(p.items),
    })),
    itemSpending,
  });
}
