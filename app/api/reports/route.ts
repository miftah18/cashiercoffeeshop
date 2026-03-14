import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { orders, orderItems, inventory, shifts, employees } from '@/db/schema';
import { sql, and, eq, gte } from 'drizzle-orm';

export async function GET(req: NextRequest) {
  const period = new URL(req.url).searchParams.get('period') || 'month';
  const now = new Date();
  let dateFrom: Date | null = null;
  if (period === 'today') { dateFrom = new Date(now); dateFrom.setHours(0,0,0,0); }
  else if (period === 'week') { dateFrom = new Date(now); dateFrom.setDate(now.getDate()-6); dateFrom.setHours(0,0,0,0); }
  else if (period === 'month') { dateFrom = new Date(now); dateFrom.setDate(now.getDate()-29); dateFrom.setHours(0,0,0,0); }

  const tz = 'Asia/Jakarta';
  const cond = dateFrom ? gte(orders.created_at, dateFrom) : undefined;

  // Order summary
  const [orderSummary] = await db.select({
    total_orders:     sql<number>`count(*)::int`,
    total_revenue:    sql<number>`coalesce(sum(${orders.total}),0)::float`,
    total_discount:   sql<number>`coalesce(sum(${orders.discount}),0)::float`,
    avg_order_value:  sql<number>`coalesce(avg(${orders.total}),0)::float`,
  }).from(orders).where(cond);

  // Revenue by day
  const days = period === 'today' ? 1 : period === 'week' ? 7 : 30;
  const revenueByDay: {date:string;revenue:number;orders:number}[] = [];
  for (let i = days-1; i >= 0; i--) {
    const d = new Date(now); d.setDate(d.getDate()-i);
    const ds = d.toISOString().split('T')[0];
    const [r] = await db.select({
      revenue: sql<number>`coalesce(sum(${orders.total}),0)::float`,
      cnt:     sql<number>`count(*)::int`,
    }).from(orders).where(sql`DATE(${orders.created_at} AT TIME ZONE ${tz}) = ${ds}`);
    revenueByDay.push({ date: ds, revenue: r?.revenue??0, orders: r?.cnt??0 });
  }

  // Top products
  const topQ = db.select({
    name:    orderItems.name,
    qty:     sql<number>`sum(${orderItems.qty})::int`,
    revenue: sql<number>`sum(${orderItems.subtotal})::float`,
  }).from(orderItems).innerJoin(orders, eq(orderItems.order_id, orders.id))
    .groupBy(orderItems.name).orderBy(sql`sum(${orderItems.qty}) desc`).limit(10);
  const topProducts = cond ? await topQ.where(cond) : await topQ;

  // Revenue by category
  const catQ = db.select({
    category: orderItems.name,
    revenue:  sql<number>`sum(${orderItems.subtotal})::float`,
    qty:      sql<number>`sum(${orderItems.qty})::int`,
  }).from(orderItems).innerJoin(orders, eq(orderItems.order_id, orders.id))
    .groupBy(orderItems.name).orderBy(sql`sum(${orderItems.subtotal}) desc`).limit(6);

  // Payment breakdown
  const payQ = db.select({
    payment_method: orders.payment_method,
    count: sql<number>`count(*)::int`,
    total: sql<number>`sum(${orders.total})::float`,
  }).from(orders).groupBy(orders.payment_method).orderBy(sql`sum(${orders.total}) desc`).$dynamic();
  const paymentBreakdown = cond ? await payQ.where(cond) : await payQ;

  // Cashier performance
  const cashQ = db.select({
    cashier_name:  sql<string>`coalesce(${employees.name},'Unknown')`,
    total_orders:  sql<number>`count(${orders.id})::int`,
    total_revenue: sql<number>`coalesce(sum(${orders.total}),0)::float`,
  }).from(orders).leftJoin(employees, eq(orders.cashier_id, employees.id))
    .groupBy(employees.name).orderBy(sql`sum(${orders.total}) desc`).$dynamic();
  const cashierPerformance = cond ? await cashQ.where(cond) : await cashQ;

  // Inventory stats
  const [inventoryStats] = await db.select({
    total_items:    sql<number>`count(*)::int`,
    total_value:    sql<number>`coalesce(sum(${inventory.stock}*${inventory.cost}),0)::float`,
    low_stock:      sql<number>`count(case when ${inventory.stock} < ${inventory.min_stock} and ${inventory.stock} > 0 then 1 end)::int`,
    critical_stock: sql<number>`count(case when ${inventory.stock} <= ${inventory.min_stock}*0.5 then 1 end)::int`,
    out_of_stock:   sql<number>`count(case when ${inventory.stock} <= 0 then 1 end)::int`,
  }).from(inventory);

  // Expiring items (14 days)
  const expiringItems = await db.select({ id: inventory.id, name: inventory.name, stock: inventory.stock, unit: inventory.unit, expiry: inventory.expiry })
    .from(inventory)
    .where(and(sql`${inventory.expiry} != ''`, sql`${inventory.expiry}::date BETWEEN CURRENT_DATE AND CURRENT_DATE + INTERVAL '14 days'`))
    .orderBy(inventory.expiry);

  // Shift summary
  const shiftCond = dateFrom ? and(gte(shifts.date, dateFrom.toISOString().split('T')[0]), eq(shifts.status,'completed')) : eq(shifts.status,'completed');
  const [shiftSummary] = await db.select({
    total_shifts: sql<number>`count(*)::int`,
    total_hours:  sql<number>`coalesce(sum(${shifts.hours_worked}),0)::float`,
    total_wage:   sql<number>`coalesce(sum(${shifts.hours_worked}*${employees.hourly_rate}),0)::float`,
  }).from(shifts).leftJoin(employees, eq(shifts.employee_id, employees.id)).where(shiftCond);

  // Today stats
  const todayStr = now.toISOString().split('T')[0];
  const [todayStats] = await db.select({
    today_orders:  sql<number>`count(*)::int`,
    today_revenue: sql<number>`coalesce(sum(${orders.total}),0)::float`,
  }).from(orders).where(sql`DATE(${orders.created_at} AT TIME ZONE ${tz}) = ${todayStr}`);

  return NextResponse.json({
    period,
    orderSummary:       { total_orders: orderSummary.total_orders, total_revenue: orderSummary.total_revenue, total_discount: orderSummary.total_discount, avg_order_value: orderSummary.avg_order_value },
    revenueByDay,
    topProducts,
    revenueByCategory:  await (cond ? catQ.where(cond) : catQ),
    paymentBreakdown,
    cashierPerformance,
    inventoryStats,
    expiringItems,
    stockMovement: [],
    shiftSummary:       { total_shifts: shiftSummary?.total_shifts??0, total_hours: shiftSummary?.total_hours??0, total_wage: shiftSummary?.total_wage??0 },
    todayStats:         { today_orders: todayStats?.today_orders??0, today_revenue: todayStats?.today_revenue??0 },
  });
}
