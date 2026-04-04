"use client";

import { useEffect, useState, useCallback } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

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
}

const categories = [
  { value: "proteína", label: "🥩 Proteína" },
  { value: "vegetal", label: "🥬 Vegetal" },
  { value: "lácteo", label: "🧀 Lácteo" },
  { value: "despensa", label: "🏪 Despensa" },
  { value: "sin categoría", label: "📦 Sin categoría" },
];

export default function InventoryPage() {
  const [items, setItems] = useState<InventoryItem[]>([]);
  const [search, setSearch] = useState("");
  const [filterCategory, setFilterCategory] = useState("all");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editItem, setEditItem] = useState<InventoryItem | null>(null);

  const [form, setForm] = useState({
    name: "",
    nameEs: "",
    category: "proteína",
    quantity: "",
    unit: "",
    minStock: "",
  });

  const fetchItems = useCallback(async () => {
    const res = await fetch("/api/inventory");
    const data = await res.json();
    setItems(data);
  }, []);

  useEffect(() => {
    fetchItems();
  }, [fetchItems]);

  const filtered = items.filter((item) => {
    const matchSearch =
      item.nameEs.toLowerCase().includes(search.toLowerCase()) ||
      item.name.toLowerCase().includes(search.toLowerCase());
    const matchCategory = filterCategory === "all" || item.category === filterCategory;
    return matchSearch && matchCategory;
  });

  const handleSubmit = async () => {
    if (editItem) {
      await fetch(`/api/inventory/${editItem.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.name,
          nameEs: form.nameEs,
          category: form.category,
          quantity: parseFloat(form.quantity),
          unit: form.unit,
          minStock: form.minStock ? parseFloat(form.minStock) : null,
        }),
      });
    } else {
      await fetch("/api/inventory", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.name,
          nameEs: form.nameEs,
          category: form.category,
          quantity: parseFloat(form.quantity),
          unit: form.unit,
          minStock: form.minStock ? parseFloat(form.minStock) : null,
        }),
      });
    }
    setDialogOpen(false);
    resetForm();
    fetchItems();
  };

  const handleDelete = async (id: string) => {
    await fetch(`/api/inventory/${id}`, { method: "DELETE" });
    fetchItems();
  };

  const openEdit = (item: InventoryItem) => {
    setEditItem(item);
    setForm({
      name: item.name,
      nameEs: item.nameEs,
      category: item.category,
      quantity: item.quantity.toString(),
      unit: item.unit,
      minStock: item.minStock?.toString() ?? "",
    });
    setDialogOpen(true);
  };

  const resetForm = () => {
    setEditItem(null);
    setForm({ name: "", nameEs: "", category: "proteína", quantity: "", unit: "", minStock: "" });
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold text-zinc-100">
          📦 <span className="text-amber-500">Inventario</span>
        </h1>
        <Dialog open={dialogOpen} onOpenChange={(open) => { setDialogOpen(open); if (!open) resetForm(); }}>
          <DialogTrigger
            render={<Button className="bg-amber-500 hover:bg-amber-600 text-black font-medium" />}
          >
            + Agregar artículo
          </DialogTrigger>
          <DialogContent className="bg-zinc-900 border-zinc-800">
            <DialogHeader>
              <DialogTitle className="text-amber-500">
                {editItem ? "Editar artículo" : "Agregar artículo"}
              </DialogTitle>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-zinc-300">Nombre (EN)</Label>
                  <Input
                    className="bg-zinc-800 border-zinc-700 text-zinc-100"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="Chicken"
                  />
                </div>
                <div>
                  <Label className="text-zinc-300">Nombre (ES)</Label>
                  <Input
                    className="bg-zinc-800 border-zinc-700 text-zinc-100"
                    value={form.nameEs}
                    onChange={(e) => setForm({ ...form, nameEs: e.target.value })}
                    placeholder="Pollo"
                  />
                </div>
              </div>
              <div>
                <Label className="text-zinc-300">Categoría</Label>
                <Select value={form.category} onValueChange={(v: string | null) => v && setForm({ ...form, category: v })}>
                  <SelectTrigger className="bg-zinc-800 border-zinc-700 text-zinc-100">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-zinc-800 border-zinc-700">
                    {categories.map((c) => (
                      <SelectItem key={c.value} value={c.value} className="text-zinc-100">
                        {c.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-3 gap-4">
                <div>
                  <Label className="text-zinc-300">Cantidad</Label>
                  <Input
                    className="bg-zinc-800 border-zinc-700 text-zinc-100"
                    type="number"
                    step="0.1"
                    value={form.quantity}
                    onChange={(e) => setForm({ ...form, quantity: e.target.value })}
                  />
                </div>
                <div>
                  <Label className="text-zinc-300">Unidad</Label>
                  <Input
                    className="bg-zinc-800 border-zinc-700 text-zinc-100"
                    value={form.unit}
                    onChange={(e) => setForm({ ...form, unit: e.target.value })}
                    placeholder="kg"
                  />
                </div>
                <div>
                  <Label className="text-zinc-300">Stock mín.</Label>
                  <Input
                    className="bg-zinc-800 border-zinc-700 text-zinc-100"
                    type="number"
                    step="0.1"
                    value={form.minStock}
                    onChange={(e) => setForm({ ...form, minStock: e.target.value })}
                  />
                </div>
              </div>
              <Button onClick={handleSubmit} className="bg-amber-500 hover:bg-amber-600 text-black font-medium">
                {editItem ? "Guardar cambios" : "Agregar"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Filters */}
      <Card className="bg-zinc-900 border-zinc-800">
        <CardContent className="pt-6">
          <div className="flex gap-4">
            <div className="flex-1">
              <Input
                className="bg-zinc-800 border-zinc-700 text-zinc-100"
                placeholder="🔍 Buscar artículo..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <Select value={filterCategory} onValueChange={(v: string | null) => v && setFilterCategory(v)}>
              <SelectTrigger className="w-48 bg-zinc-800 border-zinc-700 text-zinc-100">
                <SelectValue placeholder="Categoría" />
              </SelectTrigger>
              <SelectContent className="bg-zinc-800 border-zinc-700">
                <SelectItem value="all" className="text-zinc-100">Todas</SelectItem>
                {categories.map((c) => (
                  <SelectItem key={c.value} value={c.value} className="text-zinc-100">
                    {c.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Table */}
      <Card className="bg-zinc-900 border-zinc-800">
        <CardHeader>
          <CardTitle className="text-zinc-300">
            {filtered.length} artículo{filtered.length !== 1 ? "s" : ""}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow className="border-zinc-800">
                <TableHead className="text-zinc-400">Artículo</TableHead>
                <TableHead className="text-zinc-400">Categoría</TableHead>
                <TableHead className="text-zinc-400 text-right">Cantidad</TableHead>
                <TableHead className="text-zinc-400 text-right">Stock mín.</TableHead>
                <TableHead className="text-zinc-400">Estado</TableHead>
                <TableHead className="text-zinc-400 text-right">Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((item) => {
                const isLow = item.minStock !== null && item.quantity <= item.minStock;
                return (
                  <TableRow key={item.id} className="border-zinc-800 hover:bg-zinc-800/50">
                    <TableCell>
                      <div>
                        <span className="text-zinc-100 font-medium">{item.nameEs}</span>
                        <span className="text-zinc-500 text-sm ml-2">({item.name})</span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className="border-zinc-700 text-zinc-400">
                        {item.category}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right text-zinc-200">
                      {item.quantity} {item.unit}
                    </TableCell>
                    <TableCell className="text-right text-zinc-500">
                      {item.minStock ?? "—"}
                    </TableCell>
                    <TableCell>
                      {isLow ? (
                        <Badge className="bg-orange-500/10 text-orange-400">⚠️ Bajo</Badge>
                      ) : (
                        <Badge className="bg-green-500/10 text-green-400">✅ OK</Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          className="border-zinc-700 text-zinc-300 hover:bg-zinc-800"
                          onClick={() => openEdit(item)}
                        >
                          ✏️
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          className="border-red-900 text-red-400 hover:bg-red-900/20"
                          onClick={() => handleDelete(item.id)}
                        >
                          🗑️
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
