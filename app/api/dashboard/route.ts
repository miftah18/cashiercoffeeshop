import { NextResponse } from 'next/server';
import { db } from '@/db';
import { orders, orderItems, inventory, categories, employees, shifts } from '@/db/schema';
import { eq, lt, sql, desc, and } from 'drizzle-orm';

export async function GET() {
  const today     = new Date();
  const todayStr  = today.toISOString().split('T')[0];
  const ystStr    = new Date(today.getTime() - 86400000).toISOString().split('T')[0];

  // Today's sales
  const [todaySales] = await db.select({
    orders:  sql<number>`count(*)::int`,
    revenue: sql<number>`coalesce(sum(total),0)::float`,
    avg:     sql<number>`coalesce(avg(total),0)::float`,
  }).from(orders).where(sql`DATE(created_at AT TIME ZONE 'Asia/Jakarta') = ${todayStr}`);

  // Yesterday comparison
  const [ystSales] = await db.select({
    orders:  sql<number>`count(*)::int`,
    revenue: sql<number>`coalesce(sum(total),0)::float`,
  }).from(orders).where(sql`DATE(created_at AT TIME ZONE 'Asia/Jakarta') = ${ystStr}`);

  // Inventory alerts
  const allInv = await db.select({ id: inventory.id, stock: inventory.stock, min_stock: inventory.min_stock, expiry: inventory.expiry }).from(inventory);
  const nowMs = Date.now();
  const in7days = nowMs + 7 * 86400000;
  const invAlerts = {
    low:      allInv.filter(i => i.stock > 0 && i.stock < i.min_stock).length,
    critical: allInv.filter(i => i.stock <= i.min_stock * 0.5 && i.stock >= 0).length,
    expiring: allInv.filter(i => {
      if (!i.expiry) return false;
      const t = new Date(i.expiry).getTime();
      return t >= nowMs && t <= in7days;
    }).length,
  };

  // Inventory total value
  const [invValue] = await db.select({
    total: sql<number>`coalesce(sum(stock * cost),0)::float`,
    items: sql<number>`count(*)::int`,
  }).from(inventory);

  // Active shifts today
  const todayShifts = await db.select({ status: shifts.status }).from(shifts).where(eq(shifts.date, todayStr));
  const activeShifts = { active: todayShifts.filter(s => s.status === 'active').length, total: todayShifts.length };

  // Active employees
  const [empCount] = await db.select({ count: sql<number>`count(*)::int` }).from(employees).where(eq(employees.status, 'active'));

  // Recent 5 orders
  const recentOrders = await db.select({
    id: orders.id, order_no: orders.order_no, total: orders.total,
    payment_method: orders.payment_method, created_at: orders.created_at,
    cashier_name: employees.name,
  }).from(orders).leftJoin(employees, eq(orders.cashier_id, employees.id)).orderBy(desc(orders.id)).limit(5);

  // Week revenue
  const weekRevenue: { date: string; revenue: number }[] = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(today); d.setDate(d.getDate() - i);
    const ds = d.toISOString().split('T')[0];
    const [r] = await db.select({ revenue: sql<number>`coalesce(sum(total),0)::float` })
      .from(orders).where(sql`DATE(created_at AT TIME ZONE 'Asia/Jakarta') = ${ds}`);
    weekRevenue.push({ date: ds, revenue: r?.revenue ?? 0 });
  }

  // Low stock items
  const lowStockItems = await db.select({
    id: inventory.id, name: inventory.name, stock: inventory.stock,
    min_stock: inventory.min_stock, unit: inventory.unit, category_name: categories.name,
  }).from(inventory)
    .leftJoin(categories, eq(inventory.category_id, categories.id))
    .where(lt(inventory.stock, inventory.min_stock))
    .orderBy(sql`inventory.stock::float / NULLIF(inventory.min_stock::float, 0) ASC`)
    .limit(5);

  // Top menu today
  const topMenuToday = await db.select({
    name: orderItems.name,
    qty:  sql<number>`sum(order_items.qty)::int`,
    revenue: sql<number>`sum(order_items.subtotal)::float`,
  }).from(orderItems)
    .innerJoin(orders, and(eq(orderItems.order_id, orders.id), sql`DATE(orders.created_at AT TIME ZONE 'Asia/Jakarta') = ${todayStr}`))
    .groupBy(orderItems.name)
    .orderBy(sql`sum(order_items.qty) DESC`)
    .limit(5);

  return NextResponse.json({
    todaySales:      { orders: todaySales.orders, revenue: todaySales.revenue, avg: todaySales.avg },
    yesterdaySales:  { orders: ystSales.orders, revenue: ystSales.revenue },
    inventoryAlerts: invAlerts,
    inventoryValue:  { total: invValue.total, items: invValue.items },
    activeShifts,
    activeEmployees: { count: empCount.count },
    recentOrders: recentOrders.map(o => ({ ...o, created_at: o.created_at instanceof Date ? o.created_at.toISOString() : o.created_at })),
    weekRevenue,
    lowStockItems,
    topMenuToday,
  });
}
