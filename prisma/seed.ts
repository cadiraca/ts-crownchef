import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import { PrismaClient } from "@prisma/client";
import path from "path";

const dbPath = path.join(__dirname, "crownchef.db");
const adapter = new PrismaBetterSqlite3({ url: `file:${dbPath}` });
const prisma = new PrismaClient({ adapter });

async function main() {
  console.log("🌱 Seeding CrownChef database...");

  // Colombian Holidays 2026
  const holidays = [
    { date: new Date("2026-01-01"), name: "New Year's Day", nameEs: "Año Nuevo" },
    { date: new Date("2026-01-12"), name: "Epiphany", nameEs: "Día de los Reyes Magos" },
    { date: new Date("2026-03-23"), name: "Saint Joseph's Day", nameEs: "Día de San José" },
    { date: new Date("2026-04-02"), name: "Holy Thursday", nameEs: "Jueves Santo" },
    { date: new Date("2026-04-03"), name: "Good Friday", nameEs: "Viernes Santo" },
    { date: new Date("2026-05-01"), name: "Labour Day", nameEs: "Día del Trabajo" },
    { date: new Date("2026-05-18"), name: "Ascension Day", nameEs: "Día de la Ascensión" },
    { date: new Date("2026-06-08"), name: "Corpus Christi", nameEs: "Corpus Christi" },
    { date: new Date("2026-06-15"), name: "Sacred Heart", nameEs: "Sagrado Corazón" },
    { date: new Date("2026-07-20"), name: "Independence Day", nameEs: "Día de la Independencia" },
    { date: new Date("2026-08-07"), name: "Battle of Boyacá", nameEs: "Batalla de Boyacá" },
    { date: new Date("2026-08-17"), name: "Assumption of Mary", nameEs: "Asunción de la Virgen" },
    { date: new Date("2026-10-12"), name: "Columbus Day", nameEs: "Día de la Raza" },
    { date: new Date("2026-11-02"), name: "All Saints' Day", nameEs: "Todos los Santos" },
    { date: new Date("2026-11-16"), name: "Independence of Cartagena", nameEs: "Independencia de Cartagena" },
    { date: new Date("2026-12-08"), name: "Immaculate Conception", nameEs: "Inmaculada Concepción" },
    { date: new Date("2026-12-25"), name: "Christmas Day", nameEs: "Navidad" },
  ];

  for (const h of holidays) {
    await prisma.colombianHoliday.create({
      data: {
        ...h,
        affectsCooking: true,
      },
    });
  }
  console.log(`  ✅ ${holidays.length} Colombian holidays seeded`);

  // Seed Inventory
  const inventory = [
    // Proteins
    { name: "Chicken", nameEs: "Pollo", category: "proteína", quantity: 2, unit: "kg", minStock: 1 },
    { name: "Beef", nameEs: "Carne de res", category: "proteína", quantity: 1.5, unit: "kg", minStock: 1 },
    { name: "Pork", nameEs: "Cerdo", category: "proteína", quantity: 1, unit: "kg", minStock: 0.5 },
    { name: "Salmon", nameEs: "Salmón", category: "proteína", quantity: 0.5, unit: "kg", minStock: 0.3 },
    { name: "Trout", nameEs: "Trucha", category: "proteína", quantity: 0.5, unit: "kg", minStock: 0.3 },
    { name: "Eggs", nameEs: "Huevos", category: "proteína", quantity: 30, unit: "unidad", minStock: 12 },
    { name: "Bacon", nameEs: "Tocino", category: "proteína", quantity: 0.5, unit: "kg", minStock: 0.2 },
    // Vegetables
    { name: "Avocado", nameEs: "Aguacate", category: "vegetal", quantity: 4, unit: "unidad", minStock: 2 },
    { name: "Spinach", nameEs: "Espinaca", category: "vegetal", quantity: 0.5, unit: "kg", minStock: 0.2 },
    { name: "Broccoli", nameEs: "Brócoli", category: "vegetal", quantity: 1, unit: "kg", minStock: 0.3 },
    { name: "Cauliflower", nameEs: "Coliflor", category: "vegetal", quantity: 1, unit: "kg", minStock: 0.3 },
    { name: "Tomato", nameEs: "Tomate", category: "vegetal", quantity: 6, unit: "unidad", minStock: 3 },
    { name: "Onion", nameEs: "Cebolla", category: "vegetal", quantity: 4, unit: "unidad", minStock: 2 },
    { name: "Garlic", nameEs: "Ajo", category: "vegetal", quantity: 2, unit: "cabeza", minStock: 1 },
    { name: "Bell pepper", nameEs: "Pimentón", category: "vegetal", quantity: 3, unit: "unidad", minStock: 1 },
    { name: "Lettuce", nameEs: "Lechuga", category: "vegetal", quantity: 1, unit: "unidad", minStock: 1 },
    { name: "Cucumber", nameEs: "Pepino", category: "vegetal", quantity: 2, unit: "unidad", minStock: 1 },
    // Dairy
    { name: "Cream cheese", nameEs: "Queso crema", category: "lácteo", quantity: 1, unit: "unidad", minStock: 0.5 },
    { name: "Campesino cheese", nameEs: "Queso campesino", category: "lácteo", quantity: 0.5, unit: "kg", minStock: 0.2 },
    { name: "Butter", nameEs: "Mantequilla", category: "lácteo", quantity: 0.5, unit: "kg", minStock: 0.2 },
    { name: "Heavy cream", nameEs: "Crema de leche", category: "lácteo", quantity: 1, unit: "litro", minStock: 0.5 },
    // Pantry
    { name: "Olive oil", nameEs: "Aceite de oliva", category: "despensa", quantity: 1, unit: "litro", minStock: 0.3 },
    { name: "Coconut oil", nameEs: "Aceite de coco", category: "despensa", quantity: 0.5, unit: "litro", minStock: 0.2 },
    { name: "Salt", nameEs: "Sal", category: "despensa", quantity: 1, unit: "kg", minStock: 0.3 },
    { name: "Pepper", nameEs: "Pimienta", category: "despensa", quantity: 0.2, unit: "kg", minStock: 0.05 },
    { name: "Cumin", nameEs: "Comino", category: "despensa", quantity: 0.1, unit: "kg", minStock: 0.03 },
    { name: "Lemon", nameEs: "Limón", category: "despensa", quantity: 6, unit: "unidad", minStock: 3 },
  ];

  for (const item of inventory) {
    await prisma.inventoryItem.create({ data: item });
  }
  console.log(`  ✅ ${inventory.length} inventory items seeded`);

  console.log("🎉 Seeding complete!");
}

main()
  .catch((e) => {
    console.error("Seed error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
