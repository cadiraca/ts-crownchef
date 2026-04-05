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

  // Get purchases in period
  const purchases = await prisma.purchase.findMany({
    where: { date: { gte: startDate } },
    orderBy: { date: "desc" },
  });

  const totalSpent = purchases.reduce((sum, p) => sum + p.totalAmount, 0);
  const purchaseCount = purchases.length;
  const averagePurchase = purchaseCount > 0 ? totalSpent / purchaseCount : 0;

  // Get food logs with prices for detailed breakdown
  const foodLogs = await prisma.foodLog.findMany({
    where: {
      action: "purchase",
      createdAt: { gte: startDate },
      price: { not: null },
    },
  });

  // Top 5 most expensive items (by total spend)
  const itemTotals: Record<string, { total: number; count: number; name: string }> = {};
  for (const log of foodLogs) {
    const key = log.itemName.toLowerCase();
    if (!itemTotals[key]) {
      itemTotals[key] = { total: 0, count: 0, name: log.itemName };
    }
    itemTotals[key].total += log.price ?? 0;
    itemTotals[key].count += 1;
  }

  const topItems = Object.values(itemTotals)
    .sort((a, b) => b.total - a.total)
    .slice(0, 5)
    .map((item) => ({
      name: item.name,
      totalSpent: item.total,
      purchaseCount: item.count,
    }));

  // Spending by category — need to join with inventory to get categories
  const inventoryItems = await prisma.inventoryItem.findMany({
    select: { name: true, category: true },
  });
  const categoryMap: Record<string, string> = {};
  for (const inv of inventoryItems) {
    categoryMap[inv.name.toLowerCase()] = inv.category;
  }

  const categorySpending: Record<string, number> = {};
  for (const log of foodLogs) {
    const category = categoryMap[log.itemName.toLowerCase()] || "other";
    categorySpending[category] = (categorySpending[category] ?? 0) + (log.price ?? 0);
  }

  // Sort categories by spending
  const sortedCategories = Object.entries(categorySpending)
    .sort(([, a], [, b]) => b - a)
    .map(([category, amount]) => ({ category, amount }));

  // Recent purchases (last 5)
  const recentPurchases = purchases.slice(0, 5).map((p) => ({
    id: p.id,
    store: p.store,
    date: p.date,
    totalAmount: p.totalAmount,
    itemCount: (() => {
      try {
        return JSON.parse(p.items).length;
      } catch {
        return 0;
      }
    })(),
  }));

  return NextResponse.json({
    period,
    startDate: startDate.toISOString().split("T")[0],
    endDate: now.toISOString().split("T")[0],
    currency: "COP",
    summary: {
      totalSpent,
      purchaseCount,
      averagePurchase: Math.round(averagePurchase),
      uniqueItems: Object.keys(itemTotals).length,
    },
    topItems,
    categorySpending: sortedCategories,
    recentPurchases,
  });
}
