import { prisma } from "@/lib/prisma";
import { analyzeImage, parseJsonResponse, stripBase64Prefix } from "@/lib/vision";
import { NextRequest, NextResponse } from "next/server";

interface ReceiptItem {
  name: string;
  nameEs: string;
  quantity: number;
  unit: string;
  price: number;
}

interface ReceiptData {
  store: string;
  date: string;
  items: ReceiptItem[];
  total: number;
  currency: string;
}

const RECEIPT_PROMPT = `You are a receipt scanner for a Colombian household. Analyze this supermarket/store receipt photo.
Extract:
- store name
- date (YYYY-MM-DD format)
- each line item with: name (English), nameEs (Spanish), quantity, unit, price (in COP)
- total amount

Respond ONLY with JSON, no markdown:
{
  "store": "Éxito",
  "date": "2026-04-05",
  "items": [{"name": "chicken breast", "nameEs": "pechuga de pollo", "quantity": 2, "unit": "kg", "price": 28000}],
  "total": 156000,
  "currency": "COP"
}`;

export async function POST(request: NextRequest) {
  try {
    let imageBase64: string;
    let updateInventory = true; // default: also update inventory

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

      // Check optional flag
      const invFlag = formData.get("updateInventory");
      if (invFlag === "false" || invFlag === "0") {
        updateInventory = false;
      }
    } else {
      const body = await request.json();
      if (!body.image) {
        return NextResponse.json(
          { error: "❌ Falta el campo 'image' (base64) en el cuerpo JSON" },
          { status: 400 }
        );
      }
      imageBase64 = stripBase64Prefix(body.image);
      if (body.updateInventory === false) {
        updateInventory = false;
      }
    }

    // Call vision model
    const rawResponse = await analyzeImage(RECEIPT_PROMPT, imageBase64);

    // Parse the response
    let receipt: ReceiptData;
    try {
      receipt = parseJsonResponse<ReceiptData>(rawResponse);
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

    // Validate basic structure
    if (!receipt.items || !Array.isArray(receipt.items)) {
      return NextResponse.json(
        {
          error: "⚠️ El modelo no pudo extraer artículos del recibo",
          rawResponse,
        },
        { status: 422 }
      );
    }

    // Normalize data
    const store = receipt.store || "Tienda desconocida";
    const date = receipt.date
      ? new Date(receipt.date)
      : new Date();
    const total = typeof receipt.total === "number" ? receipt.total : 0;
    const currency = receipt.currency || "COP";

    // Normalize items
    const normalizedItems = receipt.items.map((item) => ({
      name: (item.name || "unknown").toLowerCase().trim(),
      nameEs: (item.nameEs || item.name || "desconocido").trim(),
      quantity: typeof item.quantity === "number" && item.quantity > 0
        ? item.quantity
        : 1,
      unit: (item.unit || "unidad").toLowerCase().trim(),
      price: typeof item.price === "number" ? item.price : 0,
    }));

    // Create Purchase record
    const purchase = await prisma.purchase.create({
      data: {
        store,
        date,
        totalAmount: total,
        currency,
        items: JSON.stringify(normalizedItems),
        note: `Escaneado por visión AI`,
      },
    });

    // Log each item in FoodLog
    for (const item of normalizedItems) {
      await prisma.foodLog.create({
        data: {
          action: "purchase",
          itemName: item.name,
          quantity: item.quantity,
          unit: item.unit,
          price: item.price,
          source: store,
          note: `Recibo escaneado - Compra #${purchase.id}`,
        },
      });
    }

    // Optionally update inventory
    let inventoryUpdates = 0;
    if (updateInventory) {
      for (const item of normalizedItems) {
        await prisma.inventoryItem.upsert({
          where: { name: item.name },
          update: {
            quantity: { increment: item.quantity },
            nameEs: item.nameEs,
            unit: item.unit,
          },
          create: {
            name: item.name,
            nameEs: item.nameEs,
            category: "other", // receipts don't always have category info
            quantity: item.quantity,
            unit: item.unit,
          },
        });
        inventoryUpdates++;
      }
    }

    return NextResponse.json({
      message: `🧾 Recibo de ${store} procesado: ${normalizedItems.length} artículos, total ${currency} ${total.toLocaleString("es-CO")}`,
      purchaseId: purchase.id,
      receipt: {
        store,
        date: date.toISOString().split("T")[0],
        items: normalizedItems,
        total,
        currency,
      },
      itemCount: normalizedItems.length,
      inventoryUpdated: updateInventory,
      inventoryUpdates,
    });
  } catch (error) {
    console.error("Error en /api/receipt/scan:", error);
    return NextResponse.json(
      {
        error: "❌ Error al procesar el recibo",
        details: error instanceof Error ? error.message : String(error),
      },
      { status: 500 }
    );
  }
}
