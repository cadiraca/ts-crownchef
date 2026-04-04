#!/usr/bin/env -S npx tsx
import { Command } from "commander";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import { PrismaClient } from "@prisma/client";
import path from "path";

const dbPath = path.join(__dirname, "..", "prisma", "crownchef.db");
const adapter = new PrismaBetterSqlite3({ url: `file:${dbPath}` });
const prisma = new PrismaClient({ adapter });

const program = new Command();

program
  .name("crownchef")
  .description("🍳 CrownChef — Gestión de cocina de la Casa Real")
  .version("0.1.0");

// ─── Inventory ───
program
  .command("inventory")
  .description("Listar inventario")
  .action(async () => {
    const items = await prisma.inventoryItem.findMany({
      orderBy: [{ category: "asc" }, { nameEs: "asc" }],
    });

    if (items.length === 0) {
      console.log("📦 Inventario vacío");
      return;
    }

    let currentCategory = "";
    for (const item of items) {
      if (item.category !== currentCategory) {
        currentCategory = item.category;
        console.log(`\n📂 ${currentCategory.toUpperCase()}`);
        console.log("─".repeat(40));
      }
      const low = item.minStock && item.quantity <= item.minStock ? " ⚠️ BAJO" : "";
      console.log(`  ${item.nameEs} (${item.name}): ${item.quantity} ${item.unit}${low}`);
    }
    console.log();
  });

// ─── Add ───
program
  .command("add <name> <quantity> <unit>")
  .description("Agregar o actualizar artículo en inventario")
  .action(async (name: string, quantity: string, unit: string) => {
    const qty = parseFloat(quantity);
    if (isNaN(qty)) {
      console.error("❌ La cantidad debe ser un número");
      process.exit(1);
    }

    const existing = await prisma.inventoryItem.findUnique({ where: { name } });
    if (existing) {
      await prisma.inventoryItem.update({
        where: { name },
        data: { quantity: { increment: qty } },
      });
      console.log(`✅ ${name}: +${qty} ${unit} (total: ${existing.quantity + qty} ${existing.unit})`);
    } else {
      await prisma.inventoryItem.create({
        data: { name, nameEs: name, category: "sin categoría", quantity: qty, unit },
      });
      console.log(`✅ Nuevo artículo: ${name} — ${qty} ${unit}`);
    }
  });

// ─── Remove ───
program
  .command("remove <name> [quantity]")
  .description("Remover o reducir artículo del inventario")
  .action(async (name: string, quantity?: string) => {
    const item = await prisma.inventoryItem.findUnique({ where: { name } });
    if (!item) {
      console.error(`❌ No se encontró: ${name}`);
      process.exit(1);
    }

    if (!quantity) {
      await prisma.inventoryItem.delete({ where: { name } });
      console.log(`🗑️ ${item.nameEs} eliminado del inventario`);
    } else {
      const qty = parseFloat(quantity);
      const newQty = Math.max(0, item.quantity - qty);
      await prisma.inventoryItem.update({
        where: { name },
        data: { quantity: newQty },
      });
      console.log(`✅ ${item.nameEs}: -${qty} ${item.unit} (quedan: ${newQty} ${item.unit})`);
    }
  });

// ─── Menu ───
const menuCmd = program
  .command("menu")
  .description("Ver menú semanal")
  .option("--week <date>", "Semana (YYYY-MM-DD)")
  .action(async (opts) => {
    const weekStart = getWeekStart(opts.week);
    const items = await prisma.menuItem.findMany({
      where: { weekStart },
      orderBy: [{ dayOfWeek: "asc" }, { mealType: "asc" }],
    });

    const dayNames = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"];

    console.log(`\n🗓️ Menú semana del ${weekStart.toISOString().split("T")[0]}\n`);

    for (let d = 0; d < 7; d++) {
      const dayItems = items.filter((i) => i.dayOfWeek === d);
      console.log(`📅 ${dayNames[d]}`);

      if (d >= 5) {
        console.log("  🍽️ Comer fuera\n");
        continue;
      }

      if (dayItems.length === 0) {
        console.log("  (sin menú)\n");
        continue;
      }

      for (const item of dayItems) {
        const type = item.mealType === "lunch" ? "🥗 Almuerzo" : "🍽️ Cena";
        console.log(`  ${type}: ${item.dishNameEs}`);
        if (item.description) console.log(`    ${item.description}`);
      }
      console.log();
    }
  });

menuCmd
  .command("generate")
  .description("Generar nuevo menú semanal (placeholder)")
  .action(async () => {
    console.log("🤖 Generación de menú por IA — próximamente");
    console.log("   Prince Rausch se encargará de esto los jueves");
  });

// ─── Shopping List ───
program
  .command("shopping-list")
  .description("Ver lista de compras")
  .option("--week <date>", "Semana (YYYY-MM-DD)")
  .action(async (opts) => {
    const where = opts.week
      ? { weekStart: new Date(opts.week) }
      : {};

    const lists = await prisma.shoppingList.findMany({
      where,
      orderBy: { createdAt: "desc" },
      take: 1,
    });

    if (lists.length === 0) {
      console.log("📝 No hay lista de compras");
      return;
    }

    const list = lists[0];
    const items = JSON.parse(list.items) as Array<{
      name: string;
      quantity: number;
      unit: string;
      estimated_price?: number;
    }>;

    console.log(`\n🛒 Lista de compras — Semana del ${list.weekStart.toISOString().split("T")[0]}`);
    console.log(`   Estado: ${list.status}\n`);

    for (const item of items) {
      const price = item.estimated_price ? ` (~$${item.estimated_price.toLocaleString()} COP)` : "";
      console.log(`  ☐ ${item.name}: ${item.quantity} ${item.unit}${price}`);
    }

    if (list.totalEstimate) {
      console.log(`\n  💰 Total estimado: $${list.totalEstimate.toLocaleString()} COP`);
    }
    console.log();
  });

// ─── Low Stock ───
program
  .command("low-stock")
  .description("Artículos con stock bajo")
  .action(async () => {
    const items = await prisma.inventoryItem.findMany({
      where: { minStock: { not: null } },
    });

    const low = items.filter((i) => i.minStock !== null && i.quantity <= i.minStock);

    if (low.length === 0) {
      console.log("✅ Todo el inventario está bien abastecido");
      return;
    }

    console.log("\n⚠️ Artículos con stock bajo:\n");
    for (const item of low) {
      console.log(`  🔴 ${item.nameEs}: ${item.quantity} ${item.unit} (mínimo: ${item.minStock} ${item.unit})`);
    }
    console.log();
  });

// ─── Expenses ───
program
  .command("expenses")
  .description("Resumen de gastos")
  .option("--week", "Gastos de esta semana")
  .option("--month", "Gastos de este mes (default)")
  .action(async (opts) => {
    const period = opts.week ? "week" : "month";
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

    const total = purchases.reduce((sum, p) => sum + p.totalAmount, 0);
    const label = period === "week" ? "esta semana" : "este mes";

    console.log(`\n💰 Gastos ${label}\n`);
    console.log(`  Total: $${total.toLocaleString()} COP`);
    console.log(`  Compras: ${purchases.length}\n`);

    for (const p of purchases) {
      const store = p.store ?? "Sin tienda";
      console.log(`  📅 ${p.date.toISOString().split("T")[0]} — ${store}: $${p.totalAmount.toLocaleString()} COP`);
    }
    console.log();
  });

// ─── Price ───
program
  .command("price <item>")
  .description("Historial de precios de un artículo")
  .action(async (item: string) => {
    const logs = await prisma.foodLog.findMany({
      where: {
        itemName: { contains: item },
        action: "purchase",
      },
      orderBy: { createdAt: "desc" },
    });

    const withPrice = logs.filter((l) => l.price !== null);

    if (withPrice.length === 0) {
      console.log(`📊 No hay historial de precios para "${item}"`);
      return;
    }

    console.log(`\n📊 Historial de precios: ${item}\n`);
    for (const log of withPrice) {
      console.log(
        `  ${log.createdAt.toISOString().split("T")[0]} — $${(log.price ?? 0).toLocaleString()} COP (${log.quantity} ${log.unit}) [${log.source ?? "?"}]`
      );
    }

    const avg = withPrice.reduce((s, l) => s + (l.price ?? 0), 0) / withPrice.length;
    console.log(`\n  📈 Promedio: $${Math.round(avg).toLocaleString()} COP`);
    console.log();
  });

// ─── Helpers ───
function getWeekStart(dateStr?: string): Date {
  const d = dateStr ? new Date(dateStr) : new Date();
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1);
  const monday = new Date(d.setDate(diff));
  monday.setHours(0, 0, 0, 0);
  return monday;
}

program.parseAsync().finally(() => prisma.$disconnect());
