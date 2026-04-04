import { prisma } from "@/lib/prisma";
import { NextRequest, NextResponse } from "next/server";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const weekParam = searchParams.get("week");

  const where = weekParam
    ? { weekStart: new Date(weekParam) }
    : {};

  const lists = await prisma.shoppingList.findMany({
    where,
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json(
    lists.map((l) => ({
      ...l,
      items: JSON.parse(l.items),
    }))
  );
}

export async function POST(request: NextRequest) {
  const body = await request.json();
  const { weekStart, items, totalEstimate } = body;

  if (!weekStart || !items) {
    return NextResponse.json(
      { error: "Faltan campos: weekStart, items" },
      { status: 400 }
    );
  }

  const list = await prisma.shoppingList.create({
    data: {
      weekStart: new Date(weekStart),
      items: typeof items === "string" ? items : JSON.stringify(items),
      totalEstimate: totalEstimate ?? null,
    },
  });

  return NextResponse.json(
    { ...list, items: JSON.parse(list.items) },
    { status: 201 }
  );
}
