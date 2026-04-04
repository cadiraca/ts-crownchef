import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

export async function GET() {
  const holidays = await prisma.colombianHoliday.findMany({
    orderBy: { date: "asc" },
  });
  return NextResponse.json(holidays);
}
