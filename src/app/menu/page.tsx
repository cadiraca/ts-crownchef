"use client";

import { useEffect, useState, useCallback } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

interface MenuItem {
  id: string;
  weekStart: string;
  dayOfWeek: number;
  mealType: string;
  dishName: string;
  dishNameEs: string;
  description: string | null;
  ingredients: string;
  recipe: string | null;
  tips: string | null;
  servings: number;
}

const dayNames = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"];
const dayDescriptions = [
  "Comida de casa (cocina del viernes)",
  "Comida de casa (cocina del viernes)",
  "Bertha cocina: cena mié + jueves",
  "Comida de casa (cocina del miércoles)",
  "Bertha cocina: vie + lun + mar",
  "🍽️ Comer fuera",
  "🍽️ Comer fuera",
];

function getWeekStartStr(offset: number = 0): string {
  const d = new Date();
  d.setDate(d.getDate() + offset * 7);
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1);
  const monday = new Date(d.getFullYear(), d.getMonth(), diff);
  return monday.toISOString().split("T")[0];
}

export default function MenuPage() {
  const [weekOffset, setWeekOffset] = useState(0);
  const [weekStart, setWeekStart] = useState(getWeekStartStr(0));
  const [items, setItems] = useState<MenuItem[]>([]);

  const fetchMenu = useCallback(async () => {
    const ws = getWeekStartStr(weekOffset);
    setWeekStart(ws);
    const res = await fetch(`/api/menu?week=${ws}`);
    const data = await res.json();
    setItems(data.items);
  }, [weekOffset]);

  useEffect(() => {
    fetchMenu();
  }, [fetchMenu]);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold text-zinc-100">
          🗓️ <span className="text-amber-500">Menú semanal</span>
        </h1>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            className="border-zinc-700 text-zinc-300 hover:bg-zinc-800"
            onClick={() => setWeekOffset((o) => o - 1)}
          >
            ← Anterior
          </Button>
          <span className="text-zinc-400 px-3">Semana del {weekStart}</span>
          <Button
            variant="outline"
            className="border-zinc-700 text-zinc-300 hover:bg-zinc-800"
            onClick={() => setWeekOffset((o) => o + 1)}
          >
            Siguiente →
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {dayNames.map((name, i) => {
          const dayItems = items.filter((m) => m.dayOfWeek === i);
          const isWeekend = i >= 5;
          const isCookingDay = i === 2 || i === 4; // Wed or Fri

          return (
            <Card
              key={i}
              className={`border-zinc-800 ${
                isWeekend
                  ? "bg-zinc-900/50 border-dashed"
                  : isCookingDay
                  ? "bg-zinc-900 border-amber-500/30"
                  : "bg-zinc-900"
              }`}
            >
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center justify-between">
                  <span className={`text-lg ${isWeekend ? "text-zinc-500" : "text-zinc-200"}`}>
                    {name}
                  </span>
                  {isCookingDay && (
                    <Badge className="bg-amber-500/10 text-amber-400 text-xs">
                      👩‍🍳 Bertha
                    </Badge>
                  )}
                </CardTitle>
                <p className="text-xs text-zinc-500">{dayDescriptions[i]}</p>
              </CardHeader>
              <CardContent>
                {isWeekend ? (
                  <div className="text-center py-6">
                    <span className="text-4xl">🍽️</span>
                    <p className="text-zinc-500 mt-2">Comer fuera</p>
                  </div>
                ) : dayItems.length === 0 ? (
                  <div className="text-center py-6">
                    <span className="text-4xl opacity-30">🍳</span>
                    <p className="text-zinc-600 mt-2 italic">Sin menú</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {dayItems.map((item) => (
                      <div key={item.id} className="p-3 rounded-lg bg-zinc-800/50 space-y-1">
                        <div className="flex items-center gap-2">
                          <Badge
                            variant="outline"
                            className={`text-xs ${
                              item.mealType === "lunch"
                                ? "border-amber-500/30 text-amber-400"
                                : "border-orange-500/30 text-orange-400"
                            }`}
                          >
                            {item.mealType === "lunch" ? "🥗 Almuerzo" : "🍽️ Cena"}
                          </Badge>
                        </div>
                        <p className="font-medium text-zinc-100">{item.dishNameEs}</p>
                        {item.description && (
                          <p className="text-xs text-zinc-400">{item.description}</p>
                        )}
                        <p className="text-xs text-zinc-500">
                          {item.servings} porciones
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Schedule Legend */}
      <Card className="bg-zinc-900 border-zinc-800">
        <CardHeader>
          <CardTitle className="text-zinc-400 text-sm">📋 Programa semanal</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
            <div className="space-y-2">
              <p className="text-zinc-300">
                <span className="text-amber-500 font-medium">Viernes (Bertha):</span>{" "}
                Cocina 6 comidas — Vie A+C, Lun A+C, Mar A+C
              </p>
              <p className="text-zinc-300">
                <span className="text-amber-500 font-medium">Miércoles (Bertha):</span>{" "}
                Cocina 3 comidas — Mié C, Jue A+C
              </p>
            </div>
            <div className="space-y-2">
              <p className="text-zinc-300">
                <span className="text-zinc-500 font-medium">Sáb-Dom:</span>{" "}
                Comer fuera (almuerzo y cena)
              </p>
              <p className="text-zinc-300">
                <span className="text-amber-400 font-medium">Jueves:</span>{" "}
                Prince Rausch pregunta deseos + genera menú
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
