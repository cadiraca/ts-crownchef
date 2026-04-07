#!/usr/bin/env -S npx tsx
import { Command } from "commander";

// Default: direct port (bypasses Traefik, works from carlab and local network)
// Override with CROWNCHEF_API env var for remote access
const API_BASE = process.env.CROWNCHEF_API || "http://192.168.1.56:3100";

// ─── HTTP helpers ───

async function api<T = unknown>(path: string, options?: RequestInit): Promise<T> {
  const url = `${API_BASE}${path}`;
  const res = await fetch(url, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(options?.headers as Record<string, string> || {}),
    },
  });

  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(`API error ${res.status}: ${body.slice(0, 200)}`);
  }

  return res.json() as Promise<T>;
}

async function apiGet<T = unknown>(path: string): Promise<T> {
  return api<T>(path);
}

async function apiPost<T = unknown>(path: string, body: unknown): Promise<T> {
  return api<T>(path, { method: "POST", body: JSON.stringify(body) });
}

async function apiPatch<T = unknown>(path: string, body: unknown): Promise<T> {
  return api<T>(path, { method: "PATCH", body: JSON.stringify(body) });
}

async function apiDelete<T = unknown>(path: string): Promise<T> {
  return api<T>(path, { method: "DELETE" });
}

// ─── Types ───

interface InventoryItem {
  id: string;
  name: string;
  nameEs: string;
  category: string;
  quantity: number;
  unit: string;
  minStock: number | null;
  expiresAt: string | null;
  updatedAt: string;
  createdAt: string;
}

interface MenuItem {
  id: string;
  weekStart: string;
  dayOfWeek: number;
  mealType: string;
  dishName: string;
  dishNameEs: string;
  description?: string;
}

interface ShoppingList {
  id: string;
  weekStart: string;
  status: string;
  items: string;
  totalEstimate: number | null;
  createdAt: string;
}

interface Purchase {
  id: string;
  store: string | null;
  totalAmount: number;
  date: string;
  note?: string;
}

interface ExpenseSummary {
  total: number;
  count: number;
  purchases: Purchase[];
  topItems?: Array<{ name: string; total: number }>;
  byCategory?: Record<string, number>;
}

// ─── CLI ───

const program = new Command();

program
  .name("crownchef")
  .description("🍳 CrownChef — Gestión de cocina de la Casa Real")
  .version("0.2.0")
  .option("--api <url>", "CrownChef API URL", API_BASE);

// ─── Inventory ───
program
  .command("inventory")
  .alias("inv")
  .description("Listar inventario")
  .action(async () => {
    const items = await apiGet<InventoryItem[]>("/api/inventory");

    if (items.length === 0) {
      console.log("📦 Inventario vacío");
      return;
    }

    // Group by category
    const grouped = new Map<string, InventoryItem[]>();
    for (const item of items) {
      const cat = item.category || "sin categoría";
      if (!grouped.has(cat)) grouped.set(cat, []);
      grouped.get(cat)!.push(item);
    }

    for (const [category, catItems] of [...grouped.entries()].sort((a, b) => a[0].localeCompare(b[0]))) {
      console.log(`\n📂 ${category.toUpperCase()}`);
      console.log("─".repeat(40));
      for (const item of catItems.sort((a, b) => (a.nameEs || a.name).localeCompare(b.nameEs || b.name))) {
        const low = item.minStock && item.quantity <= item.minStock ? " ⚠️ BAJO" : "";
        console.log(`  ${item.nameEs || item.name} (${item.name}): ${item.quantity} ${item.unit}${low}`);
      }
    }
    console.log();
  });

// ─── Add ───
program
  .command("add <name> <quantity> <unit>")
  .description("Agregar o actualizar artículo en inventario")
  .option("-c, --category <category>", "Categoría del artículo", "other")
  .option("--es <nameEs>", "Nombre en español")
  .action(async (name: string, quantity: string, unit: string, opts) => {
    const qty = parseFloat(quantity);
    if (isNaN(qty)) {
      console.error("❌ La cantidad debe ser un número");
      process.exit(1);
    }

    const result = await apiPost<InventoryItem>("/api/inventory", {
      name: name.toLowerCase().trim(),
      nameEs: opts.es || name,
      category: opts.category,
      quantity: qty,
      unit,
    });

    console.log(`✅ ${result.nameEs || result.name}: ${result.quantity} ${result.unit} (${result.category})`);
  });

// ─── Remove ───
program
  .command("remove <name> [quantity]")
  .description("Remover o reducir artículo del inventario")
  .action(async (name: string, quantity?: string) => {
    // Find the item first
    const items = await apiGet<InventoryItem[]>("/api/inventory");
    const item = items.find(
      (i) => i.name.toLowerCase() === name.toLowerCase() || i.nameEs.toLowerCase() === name.toLowerCase()
    );

    if (!item) {
      console.error(`❌ No se encontró: ${name}`);
      process.exit(1);
    }

    if (!quantity) {
      await apiDelete(`/api/inventory/${item.id}`);
      console.log(`🗑️ ${item.nameEs || item.name} eliminado del inventario`);
    } else {
      const qty = parseFloat(quantity);
      const newQty = Math.max(0, item.quantity - qty);
      await apiPatch(`/api/inventory/${item.id}`, { quantity: newQty });
      console.log(`✅ ${item.nameEs || item.name}: -${qty} ${item.unit} (quedan: ${newQty} ${item.unit})`);
    }
  });

// ─── Menu ───
const menuCmd = program
  .command("menu")
  .description("Ver menú semanal")
  .option("--week <date>", "Semana (YYYY-MM-DD)")
  .action(async (opts) => {
    const params = opts.week ? `?week=${opts.week}` : "";
    const response = await apiGet<{ weekStart: string; items: MenuItem[] } | MenuItem[]>(`/api/menu${params}`);
    const items: MenuItem[] = Array.isArray(response) ? response : (response.items || []);
    const dayNames = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"];

    console.log(`\n🗓️ Menú semanal\n`);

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
        console.log(`  ${type}: ${item.dishNameEs || item.dishName}`);
        if (item.description) console.log(`    ${item.description}`);
      }
      console.log();
    }
  });

// ─── Shopping List ───
program
  .command("shopping-list")
  .alias("shop")
  .description("Ver lista de compras")
  .option("--week <date>", "Semana (YYYY-MM-DD)")
  .action(async (opts) => {
    const params = opts.week ? `?week=${opts.week}` : "";
    const lists = await apiGet<ShoppingList[]>(`/api/shopping-list${params}`);

    if (!lists || lists.length === 0) {
      console.log("📝 No hay lista de compras");
      return;
    }

    const list = Array.isArray(lists) ? lists[0] : lists;
    let items: Array<{ name: string; quantity: number; unit: string; estimated_price?: number }>;
    try {
      items = typeof list.items === "string" ? JSON.parse(list.items) : list.items;
    } catch {
      console.log("📝 No se pudo leer la lista de compras");
      return;
    }

    console.log(`\n🛒 Lista de compras — Semana del ${list.weekStart?.split?.("T")?.[0] || "?"}`);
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
  .alias("low")
  .description("Artículos con stock bajo")
  .action(async () => {
    const items = await apiGet<InventoryItem[]>("/api/inventory");
    const low = items.filter((i) => i.minStock !== null && i.quantity <= i.minStock);

    if (low.length === 0) {
      console.log("✅ Todo el inventario está bien abastecido");
      return;
    }

    console.log("\n⚠️ Artículos con stock bajo:\n");
    for (const item of low) {
      console.log(`  🔴 ${item.nameEs || item.name}: ${item.quantity} ${item.unit} (mínimo: ${item.minStock} ${item.unit})`);
    }
    console.log();
  });

// ─── Expenses ───
program
  .command("expenses")
  .alias("exp")
  .description("Resumen de gastos")
  .option("--week", "Gastos de esta semana")
  .option("--month", "Gastos de este mes (default)")
  .action(async (opts) => {
    const period = opts.week ? "week" : "month";
    const data = await apiGet<ExpenseSummary | Purchase[]>(`/api/expenses?period=${period}`);

    // Handle both response formats
    let purchases: Purchase[];
    let total: number;

    if (Array.isArray(data)) {
      purchases = data;
      total = purchases.reduce((sum, p) => sum + p.totalAmount, 0);
    } else {
      purchases = data.purchases || [];
      total = data.total || (data as any).totalSpent || purchases.reduce((sum, p) => sum + p.totalAmount, 0);
    }

    const label = period === "week" ? "esta semana" : "este mes";

    console.log(`\n💰 Gastos ${label}\n`);
    console.log(`  Total: $${total.toLocaleString()} COP`);
    console.log(`  Compras: ${purchases.length}\n`);

    for (const p of purchases) {
      const store = p.store ?? "Sin tienda";
      const date = p.date?.split?.("T")?.[0] || "?";
      console.log(`  📅 ${date} — ${store}: $${p.totalAmount.toLocaleString()} COP`);
    }
    console.log();
  });

// ─── Expenses Summary ───
program
  .command("expenses-summary")
  .alias("exps")
  .description("Resumen detallado de gastos")
  .option("--week", "Esta semana")
  .option("--month", "Este mes (default)")
  .action(async (opts) => {
    const period = opts.week ? "week" : "month";
    const data = await apiGet<ExpenseSummary>(`/api/expenses/summary?period=${period}`);

    const label = period === "week" ? "esta semana" : "este mes";
    const total = data.total ?? (data as any).summary?.totalSpent ?? 0;
    console.log(`\n📊 Resumen de gastos ${label}\n`);
    console.log(`  Total: $${total.toLocaleString()} COP`);

    // Handle both: { topItems: [{name, total}] } or { topItems: [{name, totalSpent}] }
    const topItems = data.topItems as Array<{ name: string; total?: number; totalSpent?: number }> | undefined;
    if (topItems?.length) {
      console.log("\n  🏆 Top artículos:");
      for (const item of topItems.slice(0, 5)) {
        const amount = item.total ?? item.totalSpent ?? 0;
        console.log(`    ${item.name}: $${amount.toLocaleString()} COP`);
      }
    }

    // Handle both: { byCategory: {cat: amount} } or { categorySpending: [{category, amount}] }
    const catSpending = (data as any).categorySpending as Array<{ category: string; amount: number }> | undefined;
    if (catSpending?.length) {
      console.log("\n  📂 Por categoría:");
      for (const cs of catSpending) {
        console.log(`    ${cs.category}: $${cs.amount.toLocaleString()} COP`);
      }
    } else if (data.byCategory && Object.keys(data.byCategory).length > 0) {
      console.log("\n  📂 Por categoría:");
      for (const [cat, amount] of Object.entries(data.byCategory)) {
        console.log(`    ${cat}: $${(amount as number).toLocaleString()} COP`);
      }
    }
    console.log();
  });

// ─── Price ───
program
  .command("price <item>")
  .description("Historial de precios de un artículo")
  .option("--period <period>", "Periodo: week, month, year, all", "all")
  .action(async (item: string, opts) => {
    try {
      const data = await apiGet<{ prices: Array<{ date: string; price: number; quantity: number; unit: string; source: string }>; average: number }>(`/api/expenses/item/${encodeURIComponent(item)}?period=${opts.period}`);

      if (!data.prices?.length) {
        console.log(`📊 No hay historial de precios para "${item}"`);
        return;
      }

      console.log(`\n📊 Historial de precios: ${item}\n`);
      for (const p of data.prices) {
        const date = p.date?.split?.("T")?.[0] || "?";
        console.log(`  ${date} — $${(p.price || 0).toLocaleString()} COP (${p.quantity} ${p.unit}) [${p.source || "?"}]`);
      }

      if (data.average) {
        console.log(`\n  📈 Promedio: $${Math.round(data.average).toLocaleString()} COP`);
      }
      console.log();
    } catch {
      console.log(`📊 No hay historial de precios para "${item}"`);
    }
  });

// ─── Holidays ───
program
  .command("holidays")
  .alias("festivos")
  .description("Festivos colombianos próximos")
  .action(async () => {
    const holidays = await apiGet<Array<{ date: string; name: string }>>("/api/holidays");

    console.log("\n🇨🇴 Festivos colombianos\n");
    const today = new Date().toISOString().split("T")[0];
    const upcoming = holidays.filter((h) => (h.date?.split?.("T")?.[0] || h.date) >= today!).slice(0, 10);

    if (upcoming.length === 0) {
      console.log("  No hay festivos próximos registrados");
    } else {
      for (const h of upcoming) {
        const date = h.date?.split?.("T")?.[0] || h.date;
        console.log(`  📅 ${date} — ${h.name}`);
      }
    }
    console.log();
  });

// ─── Status (health check) ───
program
  .command("status")
  .description("Estado del servidor CrownChef")
  .action(async () => {
    try {
      const start = Date.now();
      await apiGet("/api/inventory");
      const ms = Date.now() - start;
      console.log(`✅ CrownChef API en ${API_BASE} — OK (${ms}ms)`);
    } catch (error) {
      console.error(`❌ CrownChef API en ${API_BASE} — ERROR`);
      console.error(`   ${error instanceof Error ? error.message : error}`);
      process.exit(1);
    }
  });

program.parseAsync();
