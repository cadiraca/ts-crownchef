import { NextResponse } from "next/server";

export async function POST() {
  // Placeholder for receipt OCR — will integrate with vision API
  return NextResponse.json({
    message: "🧾 Funcionalidad de escaneo de recibos próximamente",
    status: "placeholder",
  });
}
