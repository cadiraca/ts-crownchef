import { prisma } from "@/lib/prisma";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

function getWeekStart(): Date {
  const d = new Date();
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1);
  const monday = new Date(d.getFullYear(), d.getMonth(), diff, 0, 0, 0);
  return monday;
}

export default async function Dashboard() {
  const weekStart = getWeekStart();

  const [inventory, lowStock, menuItems, holidays, recentPurchases] = await Promise.all([
    prisma.inventoryItem.findMany(),
    prisma.inventoryItem.findMany({
      where: { minStock: { not: null } },
    }),
    prisma.menuItem.findMany({
      where: { weekStart },
      orderBy: [{ dayOfWeek: "asc" }, { mealType: "asc" }],
    }),
    prisma.colombianHoliday.findMany({
      where: {
        date: {
          gte: new Date(),
          lte: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
        },
      },
      orderBy: { date: "asc" },
    }),
    prisma.purchase.findMany({
      orderBy: { date: "desc" },
      take: 5,
    }),
  ]);

  const lowStockItems = lowStock.filter(
    (i) => i.minStock !== null && i.quantity <= i.minStock
  );

  const dayNames = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"];

  const monthTotal = recentPurchases.reduce((s, p) => s + p.totalAmount, 0);

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <h1 className="text-3xl font-bold text-zinc-100">
          <span className="text-amber-500">CrownChef</span> Dashboard
        </h1>
        <span className="text-2xl">👑🍳</span>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="bg-zinc-900 border-zinc-800">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-zinc-400">📦 Inventario</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold text-zinc-100">{inventory.length}</p>
            <p className="text-xs text-zinc-500">artículos</p>
          </CardContent>
        </Card>

        <Card className="bg-zinc-900 border-zinc-800">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-zinc-400">⚠️ Stock bajo</CardTitle>
          </CardHeader>
          <CardContent>
            <p className={`text-2xl font-bold ${lowStockItems.length > 0 ? "text-orange-500" : "text-green-500"}`}>
              {lowStockItems.length}
            </p>
            <p className="text-xs text-zinc-500">artículos</p>
          </CardContent>
        </Card>

        <Card className="bg-zinc-900 border-zinc-800">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-zinc-400">🗓️ Menú semana</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold text-zinc-100">{menuItems.length}</p>
            <p className="text-xs text-zinc-500">platos planificados</p>
          </CardContent>
        </Card>

        <Card className="bg-zinc-900 border-zinc-800">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-zinc-400">💰 Gastos recientes</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold text-amber-500">
              ${monthTotal.toLocaleString()}
            </p>
            <p className="text-xs text-zinc-500">COP</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Weekly Menu Summary */}
        <Card className="bg-zinc-900 border-zinc-800">
          <CardHeader>
            <CardTitle className="text-amber-500">
              🗓️ Menú de la semana ({weekStart.toISOString().split("T")[0]})
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {dayNames.map((name, i) => {
              const dayItems = menuItems.filter((m) => m.dayOfWeek === i);
              const isWeekend = i >= 5;

              return (
                <div key={i} className="flex items-start gap-3 py-2 border-b border-zinc-800 last:border-0">
                  <span className="font-medium text-zinc-300 w-24 shrink-0">{name}</span>
                  <div className="flex-1">
                    {isWeekend ? (
                      <span className="text-zinc-500">🍽️ Comer fuera</span>
                    ) : dayItems.length === 0 ? (
                      <span className="text-zinc-600 italic">Sin menú</span>
                    ) : (
                      <div className="space-y-1">
                        {dayItems.map((item) => (
                          <div key={item.id} className="text-sm">
                            <Badge variant="outline" className="mr-2 text-xs border-amber-500/30 text-amber-400">
                              {item.mealType === "lunch" ? "Almuerzo" : "Cena"}
                            </Badge>
                            <span className="text-zinc-200">{item.dishNameEs}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>

        {/* Low Stock + Upcoming Holidays */}
        <div className="space-y-6">
          <Card className="bg-zinc-900 border-zinc-800">
            <CardHeader>
              <CardTitle className="text-orange-500">⚠️ Artículos con stock bajo</CardTitle>
            </CardHeader>
            <CardContent>
              {lowStockItems.length === 0 ? (
                <p className="text-green-500">✅ Todo bien abastecido</p>
              ) : (
                <div className="space-y-2">
                  {lowStockItems.map((item) => (
                    <div key={item.id} className="flex justify-between items-center py-1 border-b border-zinc-800 last:border-0">
                      <span className="text-zinc-200">{item.nameEs}</span>
                      <div className="text-right">
                        <span className="text-orange-500 font-medium">{item.quantity} {item.unit}</span>
                        <span className="text-zinc-600 text-xs ml-2">(min: {item.minStock})</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="bg-zinc-900 border-zinc-800">
            <CardHeader>
              <CardTitle className="text-amber-500">🇨🇴 Próximos festivos</CardTitle>
            </CardHeader>
            <CardContent>
              {holidays.length === 0 ? (
                <p className="text-zinc-500">No hay festivos próximos</p>
              ) : (
                <div className="space-y-2">
                  {holidays.map((h) => (
                    <div key={h.id} className="flex justify-between items-center py-1 border-b border-zinc-800 last:border-0">
                      <div>
                        <span className="text-zinc-200">{h.nameEs}</span>
                        {h.affectsCooking && (
                          <Badge className="ml-2 bg-orange-500/10 text-orange-400 text-xs">
                            Afecta cocina
                          </Badge>
                        )}
                      </div>
                      <span className="text-zinc-500 text-sm">
                        {h.date.toLocaleDateString("es-CO", { month: "short", day: "numeric" })}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
