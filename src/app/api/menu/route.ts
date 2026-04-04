import { prisma } from "@/lib/prisma";
import { NextRequest, NextResponse } from "next/server";

function getWeekStart(dateStr?: string | null): Date {
  const d = dateStr ? new Date(dateStr) : new Date();
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1); // Monday
  const monday = new Date(d.setDate(diff));
  monday.setHours(0, 0, 0, 0);
  return monday;
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const weekParam = searchParams.get("week");
  const weekStart = getWeekStart(weekParam);

  const items = await prisma.menuItem.findMany({
    where: { weekStart },
    orderBy: [{ dayOfWeek: "asc" }, { mealType: "asc" }],
  });

  return NextResponse.json({
    weekStart: weekStart.toISOString().split("T")[0],
    items,
  });
}

export async function POST(request: NextRequest) {
  const body = await request.json();

  // Accept single item or array
  const items = Array.isArray(body) ? body : [body];

  const created = [];
  for (const item of items) {
    const {
      weekStart,
      dayOfWeek,
      mealType,
      dishName,
      dishNameEs,
      description,
      ingredients,
      recipe,
      tips,
      servings,
    } = item;

    if (!weekStart || dayOfWeek === undefined || !mealType || !dishName || !dishNameEs || !ingredients) {
      return NextResponse.json(
        { error: "Faltan campos: weekStart, dayOfWeek, mealType, dishName, dishNameEs, ingredients" },
        { status: 400 }
      );
    }

    const menuItem = await prisma.menuItem.create({
      data: {
        weekStart: new Date(weekStart),
        dayOfWeek,
        mealType,
        dishName,
        dishNameEs,
        description: description ?? null,
        ingredients: typeof ingredients === "string" ? ingredients : JSON.stringify(ingredients),
        recipe: recipe ?? null,
        tips: tips ?? null,
        servings: servings ?? 2,
      },
    });
    created.push(menuItem);
  }

  return NextResponse.json(created, { status: 201 });
}
