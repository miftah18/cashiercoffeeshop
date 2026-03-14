'use client';
import { useState, useEffect, useCallback } from 'react';
import { Sidebar } from '@/components/Sidebar';
import { Header } from '@/components/Header';
import { Dashboard } from '@/components/pages/Dashboard';
import { Inventory } from '@/components/pages/Inventory';
import { Transactions } from '@/components/pages/Transactions';
import { Suppliers } from '@/components/pages/Suppliers';
import { Reports } from '@/components/pages/Reports';
import { Categories } from '@/components/pages/Categories';
import { Employees } from '@/components/pages/Employees';
import { Shifts } from '@/components/pages/Shifts';
import { POS } from '@/components/pages/POS';
import { Payroll } from '@/components/pages/Payroll';
import { PurchaseOrders } from '@/components/pages/PurchaseOrders';
import { Recipes } from '@/components/pages/Recipes';
import { PageName, DBInventoryItem } from '@/types/db';
import { apiFetch } from '@/lib/api';

const MODULE_NOW = Date.now();

export default function AppShell() {
  const [page, setPage] = useState<PageName>('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [inventory, setInventory] = useState<DBInventoryItem[]>([]);

  const loadInventory = useCallback(async () => {
    try { setInventory(await apiFetch<DBInventoryItem[]>('/api/inventory')); }
    catch { /* ignore */ }
  }, []);

  useEffect(() => { loadInventory(); }, [page, loadInventory]); // eslint-disable-line react-hooks/set-state-in-effect

  const in7d = MODULE_NOW + 7 * 86400000;
  const lowItems      = inventory.filter(i => i.stock < i.min_stock);
  const expiringItems = inventory.filter(i => {
    if (!i.expiry) return false;
    const t = new Date(i.expiry).getTime();
    return t >= MODULE_NOW && t <= in7d;
  });

  const navigate = (p: string) => {
    setPage(p as PageName);
    setSidebarOpen(false);
  };

  return (
    <div className="flex h-screen max-h-screen overflow-hidden bg-[var(--muted)]">

      {/* ── Sidebar overlay (mobile) — z-[400] so below modals z-[500] ── */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[400]"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* ── Sidebar — z-[410] above overlay, below modals ── */}
      <Sidebar
        currentPage={page}
        onNavigate={navigate}
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        lowStockCount={lowItems.length}
      />

      {/* ── Main area — pushed right on desktop ── */}
      <div className="flex-1 flex flex-col lg:ml-[260px] min-w-0 bg-white min-h-0">

        {/* Header — z-[10] so modals always render above it */}
        <div className="relative z-[10] shrink-0">
          <Header
            currentPage={page}
            onToggleSidebar={() => setSidebarOpen(true)}
            onSearch={q => { if (q) navigate('inventory'); }}
            lowItems={lowItems}
            expiringItems={expiringItems}
          />
        </div>

        {/* Page content */}
        <main className="flex-1 overflow-y-auto scrollbar-hide p-4 md:p-6">
          {page === 'dashboard'       && <Dashboard onNavigate={navigate}/>}
          {page === 'pos'             && <POS/>}
          {page === 'inventory'       && <Inventory/>}
          {page === 'transactions'    && <Transactions/>}
          {page === 'purchase_orders' && <PurchaseOrders/>}
          {page === 'suppliers'       && <Suppliers/>}
          {page === 'reports'         && <Reports/>}
          {page === 'recipes'         && <Recipes/>}
          {page === 'employees'       && <Employees/>}
          {page === 'shifts'          && <Shifts/>}
          {page === 'payroll'         && <Payroll/>}
          {page === 'categories'      && <Categories/>}
        </main>
      </div>
    </div>
  );
}
