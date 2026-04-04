"use client";

import { useEffect, useState, useCallback } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

interface Purchase {
  id: string;
  store: string | null;
  date: string;
  totalAmount: number;
  currency: string;
  items: Array<{ name: string; quantity: number; unit: string; price: number }>;
  note: string | null;
}

interface ExpenseData {
  period: string;
  startDate: string;
  totalSpent: number;
  currency: string;
  purchaseCount: number;
  purchases: Purchase[];
  itemSpending: Record<string, number>;
}

export default function ExpensesPage() {
  const [period, setPeriod] = useState<"week" | "month">("month");
  const [data, setData] = useState<ExpenseData | null>(null);

  const fetchExpenses = useCallback(async () => {
    const res = await fetch(`/api/expenses?period=${period}`);
    const json = await res.json();
    setData(json);
  }, [period]);

  useEffect(() => {
    fetchExpenses();
  }, [fetchExpenses]);

  const sortedSpending = data
    ? Object.entries(data.itemSpending)
        .sort(([, a], [, b]) => b - a)
        .slice(0, 15)
    : [];

  const maxSpending = sortedSpending.length > 0 ? sortedSpending[0][1] : 1;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold text-zinc-100">
          💰 <span className="text-amber-500">Gastos</span>
        </h1>
      </div>

      <Tabs value={period} onValueChange={(v) => setPeriod(v as "week" | "month")}>
        <TabsList className="bg-zinc-900 border border-zinc-800">
          <TabsTrigger
            value="week"
            className="data-[state=active]:bg-amber-500/10 data-[state=active]:text-amber-500"
          >
            Esta semana
          </TabsTrigger>
          <TabsTrigger
            value="month"
            className="data-[state=active]:bg-amber-500/10 data-[state=active]:text-amber-500"
          >
            Este mes
          </TabsTrigger>
        </TabsList>

        <TabsContent value={period} className="mt-6">
          {!data ? (
            <p className="text-zinc-500">Cargando...</p>
          ) : (
            <div className="space-y-6">
              {/* Summary Cards */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <Card className="bg-zinc-900 border-zinc-800">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm text-zinc-400">Total gastado</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-3xl font-bold text-amber-500">
                      ${data.totalSpent.toLocaleString()}
                    </p>
                    <p className="text-xs text-zinc-500">COP</p>
                  </CardContent>
                </Card>

                <Card className="bg-zinc-900 border-zinc-800">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm text-zinc-400">Compras realizadas</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-3xl font-bold text-zinc-100">{data.purchaseCount}</p>
                    <p className="text-xs text-zinc-500">
                      desde {new Date(data.startDate).toLocaleDateString("es-CO")}
                    </p>
                  </CardContent>
                </Card>

                <Card className="bg-zinc-900 border-zinc-800">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm text-zinc-400">Promedio por compra</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-3xl font-bold text-zinc-100">
                      ${data.purchaseCount > 0
                        ? Math.round(data.totalSpent / data.purchaseCount).toLocaleString()
                        : 0}
                    </p>
                    <p className="text-xs text-zinc-500">COP</p>
                  </CardContent>
                </Card>
              </div>

              {/* Spending by item bar chart */}
              {sortedSpending.length > 0 && (
                <Card className="bg-zinc-900 border-zinc-800">
                  <CardHeader>
                    <CardTitle className="text-amber-500">📊 Gasto por artículo</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      {sortedSpending.map(([name, amount]) => (
                        <div key={name} className="space-y-1">
                          <div className="flex justify-between text-sm">
                            <span className="text-zinc-300">{name}</span>
                            <span className="text-amber-400">
                              ${amount.toLocaleString()} COP
                            </span>
                          </div>
                          <div className="w-full bg-zinc-800 rounded-full h-2">
                            <div
                              className="bg-gradient-to-r from-amber-500 to-orange-500 h-2 rounded-full transition-all"
                              style={{ width: `${(amount / maxSpending) * 100}%` }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Purchase history */}
              <Card className="bg-zinc-900 border-zinc-800">
                <CardHeader>
                  <CardTitle className="text-zinc-300">🧾 Historial de compras</CardTitle>
                </CardHeader>
                <CardContent>
                  {data.purchases.length === 0 ? (
                    <div className="text-center py-8">
                      <span className="text-4xl opacity-30">🧾</span>
                      <p className="text-zinc-500 mt-4">No hay compras registradas</p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {data.purchases.map((purchase) => (
                        <div
                          key={purchase.id}
                          className="p-4 bg-zinc-800/50 rounded-lg space-y-2"
                        >
                          <div className="flex justify-between items-center">
                            <div className="flex items-center gap-2">
                              <span className="font-medium text-zinc-200">
                                {purchase.store ?? "Sin tienda"}
                              </span>
                              <Badge variant="outline" className="border-zinc-700 text-zinc-400 text-xs">
                                {new Date(purchase.date).toLocaleDateString("es-CO")}
                              </Badge>
                            </div>
                            <span className="text-lg font-bold text-amber-500">
                              ${purchase.totalAmount.toLocaleString()} COP
                            </span>
                          </div>
                          {purchase.items.length > 0 && (
                            <div className="flex flex-wrap gap-2">
                              {purchase.items.map((item, idx) => (
                                <Badge
                                  key={idx}
                                  variant="outline"
                                  className="border-zinc-700 text-zinc-400 text-xs"
                                >
                                  {item.name} ({item.quantity} {item.unit})
                                  {item.price ? ` $${item.price.toLocaleString()}` : ""}
                                </Badge>
                              ))}
                            </div>
                          )}
                          {purchase.note && (
                            <p className="text-sm text-zinc-500">📝 {purchase.note}</p>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
