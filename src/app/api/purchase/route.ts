import { prisma } from "@/lib/prisma";
import { NextRequest, NextResponse } from "next/server";

export async function POST(request: NextRequest) {
  const body = await request.json();
  const { store, totalAmount, currency, items, note, receiptImage } = body;

  if (totalAmount === undefined || !items) {
    return NextResponse.json(
      { error: "Faltan campos: totalAmount, items" },
      { status: 400 }
    );
  }

  const purchase = await prisma.purchase.create({
    data: {
      store: store ?? null,
      totalAmount,
      currency: currency ?? "COP",
      items: typeof items === "string" ? items : JSON.stringify(items),
      note: note ?? null,
      receiptImage: receiptImage ?? null,
    },
  });

  // Log each item in FoodLog
  const parsedItems = typeof items === "string" ? JSON.parse(items) : items;
  for (const item of parsedItems) {
    await prisma.foodLog.create({
      data: {
        action: "purchase",
        itemName: item.name,
        quantity: item.quantity ?? 1,
        unit: item.unit ?? "unidad",
        price: item.price ?? null,
        source: store ?? "desconocido",
      },
    });
  }

  return NextResponse.json(
    { ...purchase, items: JSON.parse(purchase.items) },
    { status: 201 }
  );
}
