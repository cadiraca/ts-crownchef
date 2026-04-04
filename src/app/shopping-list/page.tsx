"use client";

import { useEffect, useState, useCallback } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

interface ShoppingItem {
  name: string;
  quantity: number;
  unit: string;
  estimated_price?: number;
}

interface ShoppingList {
  id: string;
  weekStart: string;
  status: string;
  items: ShoppingItem[];
  totalEstimate: number | null;
  createdAt: string;
}

export default function ShoppingListPage() {
  const [lists, setLists] = useState<ShoppingList[]>([]);
  const [checkedItems, setCheckedItems] = useState<Record<string, boolean>>({});

  const fetchLists = useCallback(async () => {
    const res = await fetch("/api/shopping-list");
    const data = await res.json();
    setLists(data);
  }, []);

  useEffect(() => {
    fetchLists();
  }, [fetchLists]);

  const toggleItem = (listId: string, itemName: string) => {
    const key = `${listId}-${itemName}`;
    setCheckedItems((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const currentList = lists[0];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold text-zinc-100">
          🛒 <span className="text-amber-500">Lista de compras</span>
        </h1>
      </div>

      {!currentList ? (
        <Card className="bg-zinc-900 border-zinc-800">
          <CardContent className="py-12 text-center">
            <span className="text-6xl opacity-30">🛒</span>
            <p className="text-zinc-500 mt-4">No hay lista de compras activa</p>
            <p className="text-zinc-600 text-sm mt-2">
              Prince Rausch generará una los jueves junto con el menú semanal
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          <Card className="bg-zinc-900 border-zinc-800">
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="text-zinc-200">
                  Semana del {new Date(currentList.weekStart).toLocaleDateString("es-CO")}
                </CardTitle>
                <Badge
                  className={
                    currentList.status === "completed"
                      ? "bg-green-500/10 text-green-400"
                      : currentList.status === "shopping"
                      ? "bg-amber-500/10 text-amber-400"
                      : "bg-zinc-700 text-zinc-300"
                  }
                >
                  {currentList.status === "completed"
                    ? "✅ Completada"
                    : currentList.status === "shopping"
                    ? "🛒 Comprando"
                    : "⏳ Pendiente"}
                </Badge>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {currentList.items.map((item, idx) => {
                  const key = `${currentList.id}-${item.name}`;
                  const checked = checkedItems[key] ?? false;

                  return (
                    <div
                      key={idx}
                      className={`flex items-center justify-between p-3 rounded-lg transition-colors cursor-pointer ${
                        checked ? "bg-green-500/5 border border-green-500/20" : "bg-zinc-800/50 border border-transparent"
                      }`}
                      onClick={() => toggleItem(currentList.id, item.name)}
                    >
                      <div className="flex items-center gap-3">
                        <span className={`text-lg ${checked ? "opacity-100" : "opacity-30"}`}>
                          {checked ? "✅" : "⬜"}
                        </span>
                        <div>
                          <span className={`text-zinc-200 ${checked ? "line-through opacity-50" : ""}`}>
                            {item.name}
                          </span>
                          <span className="text-zinc-500 text-sm ml-2">
                            {item.quantity} {item.unit}
                          </span>
                        </div>
                      </div>
                      {item.estimated_price && (
                        <span className="text-amber-400 text-sm">
                          ~${item.estimated_price.toLocaleString()} COP
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>

              {currentList.totalEstimate && (
                <div className="mt-6 pt-4 border-t border-zinc-800 flex justify-between items-center">
                  <span className="text-zinc-400 font-medium">Total estimado</span>
                  <span className="text-2xl font-bold text-amber-500">
                    ${currentList.totalEstimate.toLocaleString()} COP
                  </span>
                </div>
              )}

              <div className="mt-4 text-sm text-zinc-500">
                {Object.values(checkedItems).filter(Boolean).length} de {currentList.items.length} artículos comprados
              </div>
            </CardContent>
          </Card>

          {/* Previous lists */}
          {lists.length > 1 && (
            <Card className="bg-zinc-900 border-zinc-800">
              <CardHeader>
                <CardTitle className="text-zinc-400 text-sm">📋 Listas anteriores</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {lists.slice(1).map((list) => (
                    <div key={list.id} className="flex justify-between items-center py-2 border-b border-zinc-800 last:border-0">
                      <span className="text-zinc-300">
                        Semana del {new Date(list.weekStart).toLocaleDateString("es-CO")}
                      </span>
                      <div className="flex items-center gap-2">
                        <span className="text-zinc-500 text-sm">
                          {list.items.length} artículos
                        </span>
                        {list.totalEstimate && (
                          <span className="text-amber-400 text-sm">
                            ${list.totalEstimate.toLocaleString()} COP
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      )}
    </div>
  );
}
