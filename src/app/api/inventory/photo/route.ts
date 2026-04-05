import { prisma } from "@/lib/prisma";
import { analyzeImage, parseJsonResponse, stripBase64Prefix } from "@/lib/vision";
import { NextRequest, NextResponse } from "next/server";

interface IdentifiedItem {
  name: string;
  nameEs: string;
  category: string;
  quantity: number;
  unit: string;
}

const INVENTORY_PROMPT = `You are a kitchen inventory assistant. Analyze this photo of groceries/food items.
List each item you can identify with:
- name (English)
- nameEs (Spanish)
- category (one of: protein, vegetable, fruit, dairy, grain, condiment, beverage, snack, other)
- estimated quantity
- unit (kg, g, units, liters, ml, etc.)

Respond ONLY with a JSON array, no markdown, no explanation:
[{"name": "chicken breast", "nameEs": "pechuga de pollo", "category": "protein", "quantity": 2, "unit": "kg"}, ...]`;

export async function POST(request: NextRequest) {
  try {
    let imageBase64: string;

    const contentType = request.headers.get("content-type") || "";

    if (contentType.includes("multipart/form-data")) {
      const formData = await request.formData();
      const file = formData.get("image") as File | null;

      if (!file) {
        return NextResponse.json(
          { error: "❌ No se encontró el campo 'image' en el formulario" },
          { status: 400 }
        );
      }

      const buffer = Buffer.from(await file.arrayBuffer());
      imageBase64 = buffer.toString("base64");
    } else {
      // JSON body with base64 image
      const body = await request.json();
      if (!body.image) {
        return NextResponse.json(
          { error: "❌ Falta el campo 'image' (base64) en el cuerpo JSON" },
          { status: 400 }
        );
      }
      imageBase64 = stripBase64Prefix(body.image);
    }

    // Call vision model
    const rawResponse = await analyzeImage(INVENTORY_PROMPT, imageBase64);

    // Parse the response
    let items: IdentifiedItem[];
    try {
      items = parseJsonResponse<IdentifiedItem[]>(rawResponse);
    } catch (parseError) {
      return NextResponse.json(
        {
          error: "⚠️ No se pudo interpretar la respuesta del modelo de visión",
          rawResponse,
          parseError: parseError instanceof Error ? parseError.message : String(parseError),
        },
        { status: 422 }
      );
    }

    if (!Array.isArray(items) || items.length === 0) {
      return NextResponse.json(
        {
          error: "⚠️ El modelo no identificó ningún artículo en la foto",
          rawResponse,
        },
        { status: 422 }
      );
    }

    // Validate and normalize categories
    const validCategories = [
      "protein", "vegetable", "fruit", "dairy", "grain",
      "condiment", "beverage", "snack", "other",
    ];

    // Upsert each item into inventory
    const results: Array<{
      item: IdentifiedItem;
      action: "created" | "updated";
    }> = [];

    for (const item of items) {
      const category = validCategories.includes(item.category)
        ? item.category
        : "other";

      const quantity = typeof item.quantity === "number" && item.quantity > 0
        ? item.quantity
        : 1;

      const name = (item.name || "unknown").toLowerCase().trim();
      const nameEs = (item.nameEs || item.name || "desconocido").trim();
      const unit = (item.unit || "unidad").toLowerCase().trim();

      // Check if exists
      const existing = await prisma.inventoryItem.findUnique({
        where: { name },
      });

      await prisma.inventoryItem.upsert({
        where: { name },
        update: {
          quantity: { increment: quantity },
          nameEs,
          category,
          unit,
        },
        create: {
          name,
          nameEs,
          category,
          quantity,
          unit,
        },
      });

      // Log in FoodLog
      await prisma.foodLog.create({
        data: {
          action: "photo_inventory",
          itemName: name,
          quantity,
          unit,
          source: "foto",
          note: `Identificado por visión AI`,
        },
      });

      results.push({
        item: { name, nameEs, category, quantity, unit },
        action: existing ? "updated" : "created",
      });
    }

    const created = results.filter((r) => r.action === "created").length;
    const updated = results.filter((r) => r.action === "updated").length;

    return NextResponse.json({
      message: `📸 Se identificaron ${items.length} artículos: ${created} nuevos, ${updated} actualizados`,
      itemCount: items.length,
      created,
      updated,
      items: results,
    });
  } catch (error) {
    console.error("Error en /api/inventory/photo:", error);
    return NextResponse.json(
      {
        error: "❌ Error al procesar la foto de inventario",
        details: error instanceof Error ? error.message : String(error),
      },
      { status: 500 }
    );
  }
}
