import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { shifts, employees } from '@/db/schema';
import { eq, and, gte, lte, sql } from 'drizzle-orm';

export async function GET(req: NextRequest) {
  const month = new URL(req.url).searchParams.get('month') || new Date().toISOString().slice(0,7);
  const [y, m] = month.split('-').map(Number);
  const startDate = `${y}-${String(m).padStart(2,'0')}-01`;
  const endDate   = new Date(y, m, 0).toISOString().split('T')[0];

  const payroll = await db.select({
    employee_id:       employees.id,
    employee_name:     employees.name,
    role:              employees.role,
    hourly_rate:       employees.hourly_rate,
    total_shifts:      sql<number>`count(${shifts.id})::int`,
    completed_shifts:  sql<number>`count(case when ${shifts.status}='completed' then 1 end)::int`,
    absent_shifts:     sql<number>`count(case when ${shifts.status}='absent' then 1 end)::int`,
    total_hours:       sql<number>`coalesce(sum(case when ${shifts.status}='completed' then ${shifts.hours_worked} else 0 end),0)::float`,
    gross_wage:        sql<number>`coalesce(sum(case when ${shifts.status}='completed' then ${shifts.hours_worked}*${employees.hourly_rate} else 0 end),0)::float`,
  })
  .from(employees)
  .leftJoin(shifts, and(eq(shifts.employee_id, employees.id), gte(shifts.date, startDate), lte(shifts.date, endDate)))
  .where(eq(employees.status,'active'))
  .groupBy(employees.id)
  .orderBy(employees.name);

  const [totals] = await db.select({
    total_gross:  sql<number>`coalesce(sum(case when ${shifts.status}='completed' then ${shifts.hours_worked}*${employees.hourly_rate} else 0 end),0)::float`,
    total_hours:  sql<number>`coalesce(sum(case when ${shifts.status}='completed' then ${shifts.hours_worked} else 0 end),0)::float`,
    total_shifts: sql<number>`count(case when ${shifts.status}='completed' then 1 end)::int`,
  }).from(shifts).leftJoin(employees, eq(shifts.employee_id, employees.id))
    .where(and(gte(shifts.date, startDate), lte(shifts.date, endDate)));

  const availableMonths = await db.selectDistinct({ month: sql<string>`TO_CHAR(date::date,'YYYY-MM')` })
    .from(shifts).orderBy(sql`1 desc`).limit(12);

  return NextResponse.json({ month, startDate, endDate, payroll, totals: totals??{total_gross:0,total_hours:0,total_shifts:0}, availableMonths: availableMonths.map(r=>r.month) });
}
