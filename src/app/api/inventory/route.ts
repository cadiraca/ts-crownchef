import { prisma } from "@/lib/prisma";
import { NextRequest, NextResponse } from "next/server";

export async function GET() {
  const items = await prisma.inventoryItem.findMany({
    orderBy: [{ category: "asc" }, { nameEs: "asc" }],
  });
  return NextResponse.json(items);
}

export async function POST(request: NextRequest) {
  const body = await request.json();
  const { name, nameEs, category, quantity, unit, minStock, expiresAt } = body;

  if (!name || !nameEs || !category || quantity === undefined || !unit) {
    return NextResponse.json(
      { error: "Faltan campos obligatorios: name, nameEs, category, quantity, unit" },
      { status: 400 }
    );
  }

  const item = await prisma.inventoryItem.upsert({
    where: { name },
    update: {
      quantity: { increment: quantity },
      nameEs,
      category,
      unit,
      ...(minStock !== undefined && { minStock }),
      ...(expiresAt && { expiresAt: new Date(expiresAt) }),
    },
    create: {
      name,
      nameEs,
      category,
      quantity,
      unit,
      minStock: minStock ?? null,
      expiresAt: expiresAt ? new Date(expiresAt) : null,
    },
  });

  return NextResponse.json(item, { status: 201 });
}
