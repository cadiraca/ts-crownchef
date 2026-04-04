"use client";

import { useEffect, useState, useCallback } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Separator } from "@/components/ui/separator";

interface MenuItem {
  id: string;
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

interface Ingredient {
  name: string;
  quantity: number | string;
  unit: string;
}

const dayNames = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"];

function parseIngredients(json: string): Ingredient[] {
  try {
    return JSON.parse(json);
  } catch {
    return [];
  }
}

export default function CookingSessionPage() {
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);

  const fetchMenu = useCallback(async () => {
    const res = await fetch("/api/menu");
    const data = await res.json();
    setMenuItems(data.items);
  }, []);

  useEffect(() => {
    fetchMenu();
  }, [fetchMenu]);

  // Friday session: Fri L+D, Mon L+D, Tue L+D (dayOfWeek: 4,0,1)
  const fridayItems = menuItems.filter((m) => [0, 1, 4].includes(m.dayOfWeek));
  // Wednesday session: Wed D, Thu L+D (dayOfWeek: 2 dinner, 3)
  const wednesdayItems = menuItems.filter(
    (m) => (m.dayOfWeek === 2 && m.mealType === "dinner") || m.dayOfWeek === 3
  );

  const renderMealCard = (item: MenuItem) => {
    const ingredients = parseIngredients(item.ingredients);
    return (
      <Card key={item.id} className="bg-zinc-800/50 border-zinc-700">
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between">
            <CardTitle className="text-lg text-zinc-100">{item.dishNameEs}</CardTitle>
            <div className="flex gap-2">
              <Badge variant="outline" className="border-zinc-600 text-zinc-400 text-xs">
                {dayNames[item.dayOfWeek]}
              </Badge>
              <Badge
                className={`text-xs ${
                  item.mealType === "lunch"
                    ? "bg-amber-500/10 text-amber-400"
                    : "bg-orange-500/10 text-orange-400"
                }`}
              >
                {item.mealType === "lunch" ? "🥗 Almuerzo" : "🍽️ Cena"}
              </Badge>
            </div>
          </div>
          {item.description && (
            <p className="text-sm text-zinc-400">{item.description}</p>
          )}
          <p className="text-xs text-zinc-500">👥 {item.servings} porciones</p>
        </CardHeader>
        <CardContent className="space-y-4">
          {ingredients.length > 0 && (
            <div>
              <h4 className="text-sm font-medium text-amber-400 mb-2">🧂 Ingredientes</h4>
              <ul className="space-y-1">
                {ingredients.map((ing, idx) => (
                  <li key={idx} className="text-sm text-zinc-300 flex items-center gap-2">
                    <span className="text-zinc-600">•</span>
                    {ing.name}: {ing.quantity} {ing.unit}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {item.recipe && (
            <div>
              <Separator className="bg-zinc-700 my-3" />
              <h4 className="text-sm font-medium text-amber-400 mb-2">📝 Receta</h4>
              <p className="text-sm text-zinc-300 whitespace-pre-wrap">{item.recipe}</p>
            </div>
          )}

          {item.tips && (
            <div>
              <h4 className="text-sm font-medium text-orange-400 mb-1">💡 Tips</h4>
              <p className="text-sm text-zinc-400">{item.tips}</p>
            </div>
          )}
        </CardContent>
      </Card>
    );
  };

  const renderSession = (items: MenuItem[], sessionName: string, mealCount: string) => {
    if (items.length === 0) {
      return (
        <div className="text-center py-12">
          <span className="text-6xl opacity-30">👩‍🍳</span>
          <p className="text-zinc-500 mt-4">No hay menú para esta sesión</p>
          <p className="text-zinc-600 text-sm mt-2">
            Prince Rausch generará las recetas los jueves
          </p>
        </div>
      );
    }

    // Aggregate all ingredients
    const allIngredients: Record<string, Ingredient> = {};
    for (const item of items) {
      const ings = parseIngredients(item.ingredients);
      for (const ing of ings) {
        const key = `${ing.name}-${ing.unit}`;
        if (allIngredients[key]) {
          const qty = typeof ing.quantity === 'string' ? parseFloat(ing.quantity) : ing.quantity;
          const existingQty = typeof allIngredients[key].quantity === 'string' 
            ? parseFloat(allIngredients[key].quantity as string) 
            : allIngredients[key].quantity as number;
          allIngredients[key].quantity = existingQty + qty;
        } else {
          allIngredients[key] = { ...ing };
        }
      }
    }

    return (
      <div className="space-y-6">
        <Card className="bg-zinc-900 border-amber-500/20">
          <CardHeader>
            <CardTitle className="text-amber-500">
              🧂 Ingredientes totales — {sessionName}
            </CardTitle>
            <p className="text-sm text-zinc-400">{mealCount}</p>
          </CardHeader>
          <CardContent>
            {Object.keys(allIngredients).length === 0 ? (
              <p className="text-zinc-500 italic">Sin ingredientes detallados</p>
            ) : (
              <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                {Object.values(allIngredients).map((ing, idx) => (
                  <div key={idx} className="text-sm text-zinc-300 bg-zinc-800/50 rounded px-3 py-2">
                    <span className="text-amber-400">{ing.name}</span>: {ing.quantity} {ing.unit}
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <div className="space-y-4">
          {items.map(renderMealCard)}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-zinc-100">
          👩‍🍳 <span className="text-amber-500">Sesión de cocina</span>
        </h1>
        <p className="text-zinc-500 mt-1">
          Instrucciones y recetas para Bertha
        </p>
      </div>

      <Tabs defaultValue="friday" className="w-full">
        <TabsList className="bg-zinc-900 border border-zinc-800">
          <TabsTrigger
            value="friday"
            className="data-[state=active]:bg-amber-500/10 data-[state=active]:text-amber-500"
          >
            🗓️ Viernes (6 comidas)
          </TabsTrigger>
          <TabsTrigger
            value="wednesday"
            className="data-[state=active]:bg-amber-500/10 data-[state=active]:text-amber-500"
          >
            🗓️ Miércoles (3 comidas)
          </TabsTrigger>
        </TabsList>

        <TabsContent value="friday" className="mt-6">
          {renderSession(
            fridayItems,
            "Sesión Viernes",
            "Viernes A+C, Lunes A+C, Martes A+C"
          )}
        </TabsContent>

        <TabsContent value="wednesday" className="mt-6">
          {renderSession(
            wednesdayItems,
            "Sesión Miércoles",
            "Miércoles C, Jueves A+C"
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
