import {
  pgTable, serial, text, real, integer, boolean, timestamp, pgEnum
} from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';

// ── Enums ─────────────────────────────────────────────────────────────────
export const transactionTypeEnum = pgEnum('transaction_type', ['in', 'out']);
export const shiftTypeEnum        = pgEnum('shift_type', ['morning', 'afternoon', 'evening', 'full']);
export const shiftStatusEnum      = pgEnum('shift_status', ['scheduled', 'active', 'completed', 'absent']);
export const employeeStatusEnum   = pgEnum('employee_status', ['active', 'inactive']);
export const paymentMethodEnum    = pgEnum('payment_method', ['cash', 'card', 'qris']);
export const poStatusEnum         = pgEnum('po_status', ['draft', 'sent', 'received', 'cancelled']);

// ── Tables ────────────────────────────────────────────────────────────────
export const categories = pgTable('categories', {
  id:    serial('id').primaryKey(),
  name:  text('name').notNull(),
  icon:  text('icon').default('📦').notNull(),
  color: text('color').default('bg-blue-100 text-blue-700').notNull(),
});

export const suppliers = pgTable('suppliers', {
  id:       serial('id').primaryKey(),
  name:     text('name').notNull(),
  contact:  text('contact').default('').notNull(),
  phone:    text('phone').default('').notNull(),
  email:    text('email').default('').notNull(),
  category: text('category').default('').notNull(),
});

export const inventory = pgTable('inventory', {
  id:          serial('id').primaryKey(),
  name:        text('name').notNull(),
  category_id: integer('category_id').references(() => categories.id),
  unit:        text('unit').default('pcs').notNull(),
  stock:       real('stock').default(0).notNull(),
  min_stock:   real('min_stock').default(0).notNull(),
  max_stock:   real('max_stock').default(100).notNull(),
  cost:        real('cost').default(0).notNull(),
  supplier_id: integer('supplier_id').references(() => suppliers.id),
  expiry:      text('expiry').default('').notNull(),
  notes:       text('notes').default('').notNull(),
});

export const stockTransactions = pgTable('stock_transactions', {
  id:      serial('id').primaryKey(),
  type:    transactionTypeEnum('type').notNull(),
  item_id: integer('item_id').references(() => inventory.id).notNull(),
  qty:     real('qty').notNull(),
  price:   real('price').default(0).notNull(),
  source:  text('source').default('').notNull(),
  note:    text('note').default('').notNull(),
  date:    text('date').notNull(),
});

export const employees = pgTable('employees', {
  id:          serial('id').primaryKey(),
  name:        text('name').notNull(),
  role:        text('role').notNull(),
  phone:       text('phone').default('').notNull(),
  email:       text('email').default('').notNull(),
  pin:         text('pin').default('').notNull(),
  hourly_rate: real('hourly_rate').default(0).notNull(),
  status:      employeeStatusEnum('status').default('active').notNull(),
});

export const shifts = pgTable('shifts', {
  id:           serial('id').primaryKey(),
  employee_id:  integer('employee_id').references(() => employees.id).notNull(),
  date:         text('date').notNull(),
  shift_type:   shiftTypeEnum('shift_type').notNull(),
  clock_in:     text('clock_in'),
  clock_out:    text('clock_out'),
  hours_worked: real('hours_worked').default(0).notNull(),
  notes:        text('notes').default('').notNull(),
  status:       shiftStatusEnum('status').default('scheduled').notNull(),
});

export const menuItems = pgTable('menu_items', {
  id:           serial('id').primaryKey(),
  name:         text('name').notNull(),
  category:     text('category').notNull(),
  price:        real('price').notNull(),
  cost:         real('cost').default(0).notNull(),
  image_emoji:  text('image_emoji').default('☕').notNull(),
  is_available: boolean('is_available').default(true).notNull(),
  description:  text('description').default('').notNull(),
});

export const orders = pgTable('orders', {
  id:             serial('id').primaryKey(),
  order_no:       text('order_no').unique().notNull(),
  cashier_id:     integer('cashier_id').references(() => employees.id),
  subtotal:       real('subtotal').default(0).notNull(),
  discount:       real('discount').default(0).notNull(),
  tax:            real('tax').default(0).notNull(),
  total:          real('total').default(0).notNull(),
  payment_method: paymentMethodEnum('payment_method').default('cash').notNull(),
  amount_paid:    real('amount_paid').default(0).notNull(),
  change_amount:  real('change_amount').default(0).notNull(),
  status:         text('status').default('completed').notNull(),
  notes:          text('notes').default('').notNull(),
  created_at:     timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

export const orderItems = pgTable('order_items', {
  id:           serial('id').primaryKey(),
  order_id:     integer('order_id').references(() => orders.id).notNull(),
  menu_item_id: integer('menu_item_id').references(() => menuItems.id).notNull(),
  name:         text('name').notNull(),
  qty:          integer('qty').notNull(),
  price:        real('price').notNull(),
  subtotal:     real('subtotal').notNull(),
});

export const recipes = pgTable('recipes', {
  id:                  serial('id').primaryKey(),
  menu_item_id:        integer('menu_item_id').references(() => menuItems.id).notNull(),
  inventory_item_id:   integer('inventory_item_id').references(() => inventory.id).notNull(),
  qty_used:            real('qty_used').notNull(),
  unit:                text('unit').default('unit').notNull(),
  notes:               text('notes').default('').notNull(),
});

export const purchaseOrders = pgTable('purchase_orders', {
  id:          serial('id').primaryKey(),
  po_no:       text('po_no').unique().notNull(),
  supplier_id: integer('supplier_id').references(() => suppliers.id),
  status:      poStatusEnum('status').default('draft').notNull(),
  notes:       text('notes').default('').notNull(),
  created_at:  timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  sent_at:     timestamp('sent_at', { withTimezone: true }),
  received_at: timestamp('received_at', { withTimezone: true }),
  total_value: real('total_value').default(0).notNull(),
});

export const purchaseOrderItems = pgTable('purchase_order_items', {
  id:                  serial('id').primaryKey(),
  po_id:               integer('po_id').references(() => purchaseOrders.id).notNull(),
  inventory_item_id:   integer('inventory_item_id').references(() => inventory.id).notNull(),
  item_name:           text('item_name').notNull(),
  qty_ordered:         real('qty_ordered').notNull(),
  qty_received:        real('qty_received').default(0).notNull(),
  unit:                text('unit').notNull(),
  unit_cost:           real('unit_cost').default(0).notNull(),
  subtotal:            real('subtotal').default(0).notNull(),
});

// ── Relations ─────────────────────────────────────────────────────────────
export const inventoryRelations = relations(inventory, ({ one }) => ({
  category: one(categories, { fields: [inventory.category_id], references: [categories.id] }),
  supplier: one(suppliers, { fields: [inventory.supplier_id], references: [suppliers.id] }),
}));

export const orderRelations = relations(orders, ({ one, many }) => ({
  cashier: one(employees, { fields: [orders.cashier_id], references: [employees.id] }),
  items:   many(orderItems),
}));

export const orderItemRelations = relations(orderItems, ({ one }) => ({
  order:    one(orders, { fields: [orderItems.order_id], references: [orders.id] }),
  menuItem: one(menuItems, { fields: [orderItems.menu_item_id], references: [menuItems.id] }),
}));

export const shiftRelations = relations(shifts, ({ one }) => ({
  employee: one(employees, { fields: [shifts.employee_id], references: [employees.id] }),
}));

export const recipeRelations = relations(recipes, ({ one }) => ({
  menuItem:      one(menuItems, { fields: [recipes.menu_item_id], references: [menuItems.id] }),
  inventoryItem: one(inventory, { fields: [recipes.inventory_item_id], references: [inventory.id] }),
}));
