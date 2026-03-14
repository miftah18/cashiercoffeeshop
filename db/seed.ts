import { config } from 'dotenv';
config({ path: '.env.local' });

import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import {
  categories, suppliers, inventory, employees, menuItems, shifts,
  stockTransactions, orders, orderItems, recipes
} from './schema';
import { sql } from 'drizzle-orm';

const pool = new Pool({ connectionString: process.env.DATABASE_URL! });
const db   = drizzle(pool);

async function seed() {
  console.log('🌱 Seeding database…');

  // ── Truncate all tables ──────────────────────────────────────────────────
  await db.execute(sql`
    TRUNCATE purchase_order_items, purchase_orders, recipes,
             order_items, orders, shifts, stock_transactions,
             inventory, menu_items, employees, suppliers, categories
    RESTART IDENTITY CASCADE
  `);

  // ── Categories ───────────────────────────────────────────────────────────
  const [cat1, cat2, cat3, cat4, cat5] = await db.insert(categories).values([
    { name: 'Coffee Beans',      icon: '☕', color: 'bg-amber-100 text-amber-800' },
    { name: 'Dairy & Milk',      icon: '🥛', color: 'bg-blue-100 text-blue-700' },
    { name: 'Syrups & Sauces',   icon: '🧴', color: 'bg-green-100 text-green-700' },
    { name: 'Cups & Packaging',  icon: '📦', color: 'bg-yellow-100 text-yellow-700' },
    { name: 'Tea & Beverages',   icon: '🍵', color: 'bg-purple-100 text-purple-700' },
    { name: 'Equipment',         icon: '⚙️', color: 'bg-red-100 text-red-700' },
  ]).returning();
  console.log('✓ categories');

  // ── Suppliers ─────────────────────────────────────────────────────────────
  const [sup1, sup2, sup3, sup4] = await db.insert(suppliers).values([
    { name: 'Java Highland Beans Co.', contact: 'Budi Santoso', phone: '+62 812-3456-7890', email: 'budi@javabeans.id', category: 'Coffee Beans' },
    { name: 'Fresh Dairy Indo',         contact: 'Sari Dewi',    phone: '+62 813-2345-6789', email: 'sari@freshdairy.id', category: 'Dairy & Milk' },
    { name: 'Monin Distributor',        contact: 'Ahmad',        phone: '+62 811-9876-5432', email: 'ahmad@monin.id',    category: 'Syrups' },
    { name: 'PackagingPlus',            contact: 'Linda',        phone: '+62 877-4455-6677', email: 'linda@packplus.id', category: 'Packaging' },
  ]).returning();
  console.log('✓ suppliers');

  // ── Inventory ─────────────────────────────────────────────────────────────
  const inv = await db.insert(inventory).values([
    { name: 'Arabica Gayo Beans',   category_id: cat1.id, unit: 'kg',     stock: 8,    min_stock: 10,  max_stock: 50,   cost: 120000, supplier_id: sup1.id, expiry: '2026-06-30', notes: 'Single origin Aceh Gayo' },
    { name: 'Robusta Toraja Beans', category_id: cat1.id, unit: 'kg',     stock: 22,   min_stock: 10,  max_stock: 50,   cost: 85000,  supplier_id: sup1.id, expiry: '2026-07-15', notes: '' },
    { name: 'Espresso Blend',       category_id: cat1.id, unit: 'kg',     stock: 3,    min_stock: 10,  max_stock: 30,   cost: 110000, supplier_id: sup1.id, expiry: '2026-05-30', notes: 'Urgent reorder needed' },
    { name: 'Full Cream Milk',      category_id: cat2.id, unit: 'liter',  stock: 45,   min_stock: 20,  max_stock: 100,  cost: 14000,  supplier_id: sup2.id, expiry: '2026-04-20', notes: '' },
    { name: 'Oat Milk',             category_id: cat2.id, unit: 'liter',  stock: 12,   min_stock: 15,  max_stock: 60,   cost: 32000,  supplier_id: sup2.id, expiry: '2026-05-01', notes: '' },
    { name: 'Vanilla Syrup',        category_id: cat3.id, unit: 'bottle', stock: 6,    min_stock: 5,   max_stock: 20,   cost: 95000,  supplier_id: sup3.id, expiry: '2027-01-01', notes: '' },
    { name: 'Caramel Syrup',        category_id: cat3.id, unit: 'bottle', stock: 4,    min_stock: 5,   max_stock: 20,   cost: 95000,  supplier_id: sup3.id, expiry: '2027-01-01', notes: '' },
    { name: 'Hot Paper Cup 12oz',   category_id: cat4.id, unit: 'pcs',    stock: 320,  min_stock: 200, max_stock: 1000, cost: 1200,   supplier_id: sup4.id, expiry: '',           notes: '' },
    { name: 'Cold Cup 16oz',        category_id: cat4.id, unit: 'pcs',    stock: 180,  min_stock: 150, max_stock: 800,  cost: 1500,   supplier_id: sup4.id, expiry: '',           notes: '' },
    { name: 'Chamomile Tea Bags',   category_id: cat5.id, unit: 'box',    stock: 8,    min_stock: 5,   max_stock: 30,   cost: 45000,  supplier_id: sup2.id, expiry: '2026-12-31', notes: '' },
    { name: 'Green Tea Powder',     category_id: cat5.id, unit: 'kg',     stock: 1.5,  min_stock: 2,   max_stock: 10,   cost: 180000, supplier_id: sup2.id, expiry: '2026-09-01', notes: '' },
  ]).returning();
  const [i1, , i3, i4, , i6, , i8, i9, i10, i11] = inv;
  console.log('✓ inventory');

  // ── Employees ─────────────────────────────────────────────────────────────
  const emps = await db.insert(employees).values([
    { name: 'Andi Pratama',  role: 'Barista',    phone: '+62 812-0001-0001', email: 'andi@brew.id',  pin: '1234', hourly_rate: 25000, status: 'active' as const },
    { name: 'Siti Rahayu',   role: 'Kasir',      phone: '+62 812-0002-0002', email: 'siti@brew.id',  pin: '2345', hourly_rate: 22000, status: 'active' as const },
    { name: 'Bowo Santoso',  role: 'Barista',    phone: '+62 812-0003-0003', email: 'bowo@brew.id',  pin: '3456', hourly_rate: 25000, status: 'active' as const },
    { name: 'Maya Kusuma',   role: 'Supervisor', phone: '+62 812-0004-0004', email: 'maya@brew.id',  pin: '4567', hourly_rate: 35000, status: 'active' as const },
    { name: 'Rizky Fadli',   role: 'Kasir',      phone: '+62 812-0005-0005', email: 'rizky@brew.id', pin: '5678', hourly_rate: 22000, status: 'inactive' as const },
  ]).returning();
  const [e1, e2, e3, e4] = emps;
  console.log('✓ employees');

  // ── Menu Items ────────────────────────────────────────────────────────────
  const menus = await db.insert(menuItems).values([
    { name: 'Espresso',       category: 'Coffee',     price: 18000, cost: 5000,  image_emoji: '☕', is_available: true, description: 'Single shot of rich espresso' },
    { name: 'Americano',      category: 'Coffee',     price: 22000, cost: 6000,  image_emoji: '☕', is_available: true, description: 'Espresso diluted with hot water' },
    { name: 'Cappuccino',     category: 'Coffee',     price: 28000, cost: 8000,  image_emoji: '🥛', is_available: true, description: 'Espresso with steamed milk foam' },
    { name: 'Latte',          category: 'Coffee',     price: 30000, cost: 8500,  image_emoji: '☕', is_available: true, description: 'Espresso with lots of steamed milk' },
    { name: 'V60 Pour Over',  category: 'Coffee',     price: 35000, cost: 12000, image_emoji: '☕', is_available: true, description: 'Manual brew pour over' },
    { name: 'Cold Brew',      category: 'Coffee',     price: 32000, cost: 9000,  image_emoji: '🧊', is_available: true, description: 'Cold steeped coffee 12h' },
    { name: 'Matcha Latte',   category: 'Non-Coffee', price: 32000, cost: 10000, image_emoji: '🍵', is_available: true, description: 'Japanese matcha with milk' },
    { name: 'Teh Tarik',      category: 'Non-Coffee', price: 18000, cost: 4000,  image_emoji: '🍵', is_available: true, description: 'Pulled milk tea' },
    { name: 'Lemon Tea',      category: 'Non-Coffee', price: 20000, cost: 3000,  image_emoji: '🍋', is_available: true, description: 'Iced lemon tea' },
    { name: 'Cokelat Susu',   category: 'Non-Coffee', price: 25000, cost: 6000,  image_emoji: '🍫', is_available: true, description: 'Hot chocolate milk' },
    { name: 'Croissant',      category: 'Food',       price: 22000, cost: 8000,  image_emoji: '🥐', is_available: true, description: 'Buttery French croissant' },
    { name: 'Roti Bakar',     category: 'Food',       price: 18000, cost: 5000,  image_emoji: '🍞', is_available: true, description: 'Toasted bread with jam' },
    { name: 'Banana Cake',    category: 'Food',       price: 25000, cost: 9000,  image_emoji: '🍰', is_available: true, description: 'Homemade banana cake slice' },
    { name: 'Kentang Goreng', category: 'Food',       price: 20000, cost: 6000,  image_emoji: '🍟', is_available: true, description: 'Crispy french fries' },
  ]).returning();
  const [m1,m2,m3,m4,m5,m6,m7,m8,m9,m10,,,,] = menus;
  console.log('✓ menu_items');

  // ── Recipes (BOM) ─────────────────────────────────────────────────────────
  await db.insert(recipes).values([
    // Espresso
    { menu_item_id: m1.id, inventory_item_id: i3.id, qty_used: 0.018, unit: 'kg',    notes: '18g espresso blend' },
    { menu_item_id: m1.id, inventory_item_id: i8.id, qty_used: 1,     unit: 'pcs',   notes: 'Hot cup 12oz' },
    // Americano
    { menu_item_id: m2.id, inventory_item_id: i3.id, qty_used: 0.018, unit: 'kg',    notes: '18g espresso blend' },
    { menu_item_id: m2.id, inventory_item_id: i8.id, qty_used: 1,     unit: 'pcs',   notes: 'Hot cup 12oz' },
    // Cappuccino
    { menu_item_id: m3.id, inventory_item_id: i3.id, qty_used: 0.018, unit: 'kg',    notes: 'Espresso blend 18g' },
    { menu_item_id: m3.id, inventory_item_id: i4.id, qty_used: 0.12,  unit: 'liter', notes: 'Full cream milk 120ml' },
    { menu_item_id: m3.id, inventory_item_id: i8.id, qty_used: 1,     unit: 'pcs',   notes: 'Hot cup 12oz' },
    // Latte
    { menu_item_id: m4.id, inventory_item_id: i3.id, qty_used: 0.018, unit: 'kg',    notes: 'Espresso blend 18g' },
    { menu_item_id: m4.id, inventory_item_id: i4.id, qty_used: 0.18,  unit: 'liter', notes: 'Full cream milk 180ml' },
    { menu_item_id: m4.id, inventory_item_id: i8.id, qty_used: 1,     unit: 'pcs',   notes: 'Hot cup 12oz' },
    // V60
    { menu_item_id: m5.id, inventory_item_id: i1.id, qty_used: 0.022, unit: 'kg',    notes: 'Arabica Gayo 22g' },
    { menu_item_id: m5.id, inventory_item_id: i8.id, qty_used: 1,     unit: 'pcs',   notes: 'Hot cup 12oz' },
    // Cold Brew
    { menu_item_id: m6.id, inventory_item_id: i3.id, qty_used: 0.025, unit: 'kg',    notes: 'Espresso blend 25g' },
    { menu_item_id: m6.id, inventory_item_id: i9.id, qty_used: 1,     unit: 'pcs',   notes: 'Cold cup 16oz' },
    // Matcha Latte
    { menu_item_id: m7.id, inventory_item_id: i11.id, qty_used: 0.008, unit: 'kg',    notes: 'Green tea powder 8g' },
    { menu_item_id: m7.id, inventory_item_id: i4.id,  qty_used: 0.18,  unit: 'liter', notes: 'Full cream milk 180ml' },
    { menu_item_id: m7.id, inventory_item_id: i9.id,  qty_used: 1,     unit: 'pcs',   notes: 'Cold cup 16oz' },
    // Teh Tarik
    { menu_item_id: m8.id, inventory_item_id: i10.id, qty_used: 0.05,  unit: 'box',   notes: '~1 tea bag' },
    { menu_item_id: m8.id, inventory_item_id: i4.id,  qty_used: 0.15,  unit: 'liter', notes: 'Full cream milk 150ml' },
    { menu_item_id: m8.id, inventory_item_id: i8.id,  qty_used: 1,     unit: 'pcs',   notes: 'Hot cup 12oz' },
    // Lemon Tea
    { menu_item_id: m9.id, inventory_item_id: i10.id, qty_used: 0.05,  unit: 'box',   notes: '~1 tea bag' },
    { menu_item_id: m9.id, inventory_item_id: i9.id,  qty_used: 1,     unit: 'pcs',   notes: 'Cold cup 16oz' },
    // Cokelat Susu
    { menu_item_id: m10.id, inventory_item_id: i4.id, qty_used: 0.20, unit: 'liter', notes: 'Full cream milk 200ml' },
    { menu_item_id: m10.id, inventory_item_id: i8.id, qty_used: 1,    unit: 'pcs',   notes: 'Hot cup 12oz' },
  ]);
  console.log('✓ recipes');

  // ── Shifts ────────────────────────────────────────────────────────────────
  const today     = new Date().toISOString().split('T')[0];
  const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0];
  await db.insert(shifts).values([
    { employee_id: e1.id, date: today,     shift_type: 'morning'   as const, clock_in: '07:00', clock_out: null,    hours_worked: 0,   status: 'active'    as const },
    { employee_id: e2.id, date: today,     shift_type: 'morning'   as const, clock_in: '07:05', clock_out: null,    hours_worked: 0,   status: 'active'    as const },
    { employee_id: e3.id, date: today,     shift_type: 'afternoon' as const, clock_in: null,    clock_out: null,    hours_worked: 0,   status: 'scheduled' as const },
    { employee_id: e4.id, date: today,     shift_type: 'afternoon' as const, clock_in: null,    clock_out: null,    hours_worked: 0,   status: 'scheduled' as const },
    { employee_id: e1.id, date: yesterday, shift_type: 'morning'   as const, clock_in: '07:00', clock_out: '15:00', hours_worked: 8,   status: 'completed' as const },
    { employee_id: e2.id, date: yesterday, shift_type: 'morning'   as const, clock_in: '07:10', clock_out: '15:05', hours_worked: 7.9, status: 'completed' as const },
  ]);
  console.log('✓ shifts');

  // ── Stock transactions & orders (30-day demo data) ───────────────────────
  const menuPrices: Record<number, number> = {};
  for (const m of menus) menuPrices[m.id] = m.price;

  // Seed some inventory transactions
  await db.insert(stockTransactions).values([
    { type: 'in'  as const, item_id: i1.id, qty: 20,  price: 120000, source: 'Java Highland Beans Co.', note: 'Monthly restock', date: daysAgo(25) },
    { type: 'out' as const, item_id: i4.id, qty: 10,  price: 14000,  source: 'Kitchen',                 note: 'Morning shift',   date: daysAgo(10) },
    { type: 'in'  as const, item_id: i8.id, qty: 500, price: 1200,   source: 'PackagingPlus',            note: '',               date: daysAgo(15) },
    { type: 'out' as const, item_id: i1.id, qty: 5,   price: 0,      source: 'Kitchen',                 note: 'Week use',       date: daysAgo(9) },
    { type: 'out' as const, item_id: i3.id, qty: 4,   price: 0,      source: 'Kitchen',                 note: '',               date: daysAgo(8) },
    { type: 'in'  as const, item_id: i6.id, qty: 6,   price: 95000,  source: 'Monin Distributor',       note: '',               date: daysAgo(20) },
  ]);

  // Seed 30 days of orders
  const orderData: Array<{
    order_no: string; cashier_id: number; subtotal: number; discount: number;
    tax: number; total: number; payment_method: 'cash'|'card'|'qris';
    amount_paid: number; change_amount: number; created_at: Date;
  }> = [];

  let seq = 1;
  for (let d = 29; d >= 0; d--) {
    const numOrders = 4 + Math.floor(Math.random() * 8);
    for (let j = 0; j < numOrders; j++) {
      const h = 7 + Math.floor(Math.random() * 13);
      const m = Math.floor(Math.random() * 60);
      const cashier = [e1.id, e2.id, e4.id][Math.floor(Math.random() * 3)];
      const pay = (['cash','cash','cash','qris','card'] as const)[Math.floor(Math.random() * 5)];
      const sub = (2 + Math.floor(Math.random() * 3)) * 25000 + Math.floor(Math.random() * 3) * 10000;
      const disc = Math.random() < 0.15 ? 5000 : 0;
      const tax = Math.round((sub - disc) * 0.1);
      const total = sub - disc + tax;
      const dt = new Date();
      dt.setDate(dt.getDate() - d);
      dt.setHours(h, m, 0, 0);
      orderData.push({
        order_no: `ORD-${String(seq++).padStart(6,'0')}`,
        cashier_id: cashier,
        subtotal: sub, discount: disc, tax, total,
        payment_method: pay, amount_paid: total, change_amount: 0,
        created_at: dt,
      });
    }
  }

  const insertedOrders = await db.insert(orders).values(orderData).returning();
  console.log(`✓ orders (${insertedOrders.length})`);

  // Seed order_items for each order
  const orderItemsData: Array<{
    order_id: number; menu_item_id: number; name: string;
    qty: number; price: number; subtotal: number;
  }> = [];
  for (const o of insertedOrders) {
    const n = 1 + Math.floor(Math.random() * 3);
    for (let k = 0; k < n; k++) {
      const mi = menus[Math.floor(Math.random() * menus.length)];
      const qty = 1 + Math.floor(Math.random() * 2);
      orderItemsData.push({
        order_id: o.id, menu_item_id: mi.id, name: mi.name,
        qty, price: mi.price, subtotal: mi.price * qty,
      });
    }
  }
  await db.insert(orderItems).values(orderItemsData);
  console.log(`✓ order_items (${orderItemsData.length})`);

  await pool.end();
  console.log('\n✅ Seed complete!');
}

function daysAgo(n: number): string {
  const d = new Date(Date.now() - n * 86400000);
  return d.toISOString().split('T')[0];
}

seed().catch(err => { console.error(err); process.exit(1); });
