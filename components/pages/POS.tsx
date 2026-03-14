'use client';
import { useState, useEffect, useMemo, useCallback } from 'react';
import { ShoppingCart, Plus, Minus, Trash2, CheckCircle, RefreshCw, Search, CreditCard, Banknote, Smartphone, Receipt, Clock, ChevronDown } from 'lucide-react';
import { DBMenuItem, DBOrder, DBEmployee } from '@/types/db';
import { fmtRp, fmtDateTime } from '@/lib/utils';
import { apiFetch, apiPost } from '@/lib/api';
import { useToast, Toast } from '@/components/Toast';

interface CartItem { menu_item_id: number; name: string; price: number; qty: number; subtotal: number; emoji: string; }

const CATS = ['Semua', 'Coffee', 'Non-Coffee', 'Food'];
const TAX  = 0.10;

function Spinner() {
  return (
    <div className="flex flex-col items-center justify-center h-64 gap-3">
      <div className="animate-spin w-10 h-10 border-4 border-[var(--primary)] border-t-transparent rounded-full"/>
      <p className="text-sm text-[var(--text-secondary)]">Memuat menu…</p>
    </div>
  );
}

export function POS() {
  const [menuItems, setMenuItems]     = useState<DBMenuItem[]>([]);
  const [employees, setEmployees]     = useState<DBEmployee[]>([]);
  const [recentOrders, setRecentOrders] = useState<DBOrder[]>([]);
  const [cart, setCart]               = useState<CartItem[]>([]);
  const [catFilter, setCatFilter]     = useState('Semua');
  const [search, setSearch]           = useState('');
  const [cashierId, setCashierId]     = useState<number | null>(null);
  const [discount, setDiscount]       = useState('0');
  const [payMethod, setPayMethod]     = useState<'cash'|'card'|'qris'>('cash');
  const [amountPaid, setAmountPaid]   = useState('');
  const [loading, setLoading]         = useState(true);
  const [processing, setProcessing]   = useState(false);
  const [successModal, setSuccessModal] = useState<{ orderNo: string; change: number } | null>(null);
  const [showCart, setShowCart]       = useState(false); // mobile cart toggle
  const { toast, showToast, clearToast } = useToast();

  const load = useCallback(async () => {
    setLoading(true);
    const [menu, emps, ords] = await Promise.all([
      apiFetch<DBMenuItem[]>('/api/menu'),
      apiFetch<DBEmployee[]>('/api/employees'),
      apiFetch<DBOrder[]>('/api/orders?limit=8'),
    ]);
    setMenuItems(menu.filter(m => m.is_available));
    setEmployees(emps.filter(e => e.status === 'active'));
    setRecentOrders(ords);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]); // eslint-disable-line react-hooks/set-state-in-effect

  const filtered = useMemo(() => menuItems.filter(m =>
    (catFilter === 'Semua' || m.category === catFilter) &&
    (!search || m.name.toLowerCase().includes(search.toLowerCase()))
  ), [menuItems, catFilter, search]);

  const addToCart = useCallback((item: DBMenuItem) => {
    setCart(c => {
      const ex = c.find(i => i.menu_item_id === item.id);
      if (ex) return c.map(i => i.menu_item_id === item.id ? { ...i, qty: i.qty+1, subtotal: (i.qty+1)*i.price } : i);
      return [...c, { menu_item_id: item.id, name: item.name, price: item.price, qty: 1, subtotal: item.price, emoji: item.image_emoji }];
    });
  }, []);

  const updateQty = useCallback((id: number, delta: number) => {
    setCart(c => c.map(i => i.menu_item_id===id ? {...i, qty: Math.max(0,i.qty+delta), subtotal: Math.max(0,i.qty+delta)*i.price} : i).filter(i=>i.qty>0));
  }, []);

  const subtotal    = cart.reduce((s,i)=>s+i.subtotal, 0);
  const discountAmt = Math.min(parseFloat(discount)||0, subtotal);
  const taxAmt      = Math.round((subtotal-discountAmt)*TAX);
  const total       = subtotal - discountAmt + taxAmt;
  const change      = payMethod==='cash' ? Math.max(0,(parseFloat(amountPaid)||0)-total) : 0;
  const cartQty     = cart.reduce((s,i)=>s+i.qty, 0);

  const quickAmounts = useMemo(() => {
    const opts = new Set([total, Math.ceil(total/5000)*5000, Math.ceil(total/10000)*10000, Math.ceil(total/50000)*50000, Math.ceil(total/100000)*100000]);
    return [...opts].slice(0,4);
  }, [total]);

  async function processPayment() {
    if (!cashierId) { showToast('Pilih kasir terlebih dahulu', 'error'); return; }
    if (cart.length === 0) { showToast('Keranjang kosong', 'error'); return; }
    if (payMethod==='cash' && (parseFloat(amountPaid)||0) < total) { showToast('Jumlah uang tidak cukup', 'error'); return; }
    setProcessing(true);
    try {
      const res = await apiPost<{order_no:string}>('/api/orders', {
        cashier_id: cashierId,
        items: cart.map(i=>({ menu_item_id: i.menu_item_id, name: i.name, qty: i.qty, price: i.price, subtotal: i.subtotal })),
        subtotal, discount: discountAmt, tax: taxAmt, total,
        payment_method: payMethod, amount_paid: parseFloat(amountPaid)||total, change_amount: change,
      });
      setSuccessModal({ orderNo: res.order_no, change });
      setCart([]); setDiscount('0'); setAmountPaid(''); setShowCart(false);
      await load();
    } catch (e: unknown) { showToast((e as Error).message, 'error'); }
    setProcessing(false);
  }

  if (loading) return <Spinner/>;

  return (
    <div className="fade-in h-full flex flex-col">
      {/* Header row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
        <div>
          <h1 className="text-xl font-bold text-[var(--foreground)]">Kasir / POS</h1>
          <p className="text-xs text-[var(--text-secondary)]">{menuItems.length} menu tersedia</p>
        </div>
        <div className="flex items-center gap-2">
          {/* Cashier selector — prominent */}
          <div className="relative flex-1 sm:flex-none">
            <select
              value={cashierId?.toString()||''}
              onChange={e => setCashierId(e.target.value ? parseInt(e.target.value) : null)}
              className={`w-full sm:w-48 pl-3 pr-8 py-2.5 rounded-xl text-sm font-semibold border-2 outline-none transition-all cursor-pointer appearance-none ${
                cashierId ? 'border-[var(--success)] bg-[var(--success-light)] text-[var(--success-text)]'
                           : 'border-[var(--error)] bg-[var(--error-light)] text-[var(--error-text)] animate-pulse'
              }`}
            >
              <option value="">⚠ Pilih Kasir</option>
              {employees.map(e => <option key={e.id} value={e.id}>👤 {e.name}</option>)}
            </select>
            <ChevronDown className="w-3.5 h-3.5 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-current opacity-70"/>
          </div>
          <button onClick={load} className="size-10 flex items-center justify-center rounded-xl border border-[var(--border)] hover:border-[var(--primary)] cursor-pointer transition-colors">
            <RefreshCw className="w-4 h-4 text-[var(--text-secondary)]"/>
          </button>
        </div>
      </div>

      {/* Main layout: menu left, cart right */}
      <div className="flex-1 grid grid-cols-1 xl:grid-cols-[1fr_360px] gap-4 min-h-0 overflow-hidden">

        {/* LEFT — Menu browser */}
        <div className="flex flex-col min-h-0 overflow-hidden">
          {/* Search + category filter */}
          <div className="flex flex-col sm:flex-row gap-2 mb-3 shrink-0">
            <div className="relative flex-1">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-tertiary)]"/>
              <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Cari menu…"
                className="w-full pl-9 pr-4 py-2.5 text-sm border border-[var(--border)] rounded-xl outline-none focus:border-[var(--primary)] bg-white"/>
            </div>
            <div className="flex gap-1.5 overflow-x-auto scrollbar-hide pb-0.5">
              {CATS.map(cat => (
                <button key={cat} onClick={()=>setCatFilter(cat)}
                  className={`px-3 py-2 rounded-xl text-xs font-semibold whitespace-nowrap cursor-pointer transition-all shrink-0 ${
                    catFilter===cat ? 'bg-[var(--primary)] text-white' : 'bg-[var(--muted)] text-[var(--text-secondary)] hover:bg-[var(--border)]'
                  }`}>{cat}</button>
              ))}
            </div>
          </div>

          {/* Menu grid */}
          <div className="flex-1 overflow-y-auto scrollbar-hide">
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-2.5 pb-2">
              {filtered.map(item => {
                const inCart = cart.find(c=>c.menu_item_id===item.id);
                return (
                  <button key={item.id} onClick={()=>addToCart(item)}
                    className={`relative flex flex-col items-center p-3 rounded-2xl border-2 transition-all cursor-pointer text-center group hover:shadow-md active:scale-95 ${
                      inCart ? 'border-[var(--primary)] bg-[var(--primary-light)]' : 'border-[var(--border)] bg-white hover:border-[var(--primary)]/40'
                    }`}>
                    {inCart && (
                      <span className="absolute -top-2 -right-2 size-6 bg-[var(--primary)] text-white text-[11px] font-bold rounded-full flex items-center justify-center shadow">
                        {inCart.qty}
                      </span>
                    )}
                    <span className="text-3xl mb-1.5">{item.image_emoji}</span>
                    <p className="text-xs font-semibold text-[var(--foreground)] leading-snug mb-0.5 line-clamp-2">{item.name}</p>
                    <p className="text-[11px] text-[var(--text-tertiary)]">{item.category}</p>
                    <p className="text-sm font-bold text-[var(--primary)] mt-1">{fmtRp(item.price)}</p>
                  </button>
                );
              })}
              {filtered.length===0 && (
                <div className="col-span-full py-16 text-center text-[var(--text-tertiary)]">
                  <p className="text-3xl mb-2">🔍</p>
                  <p className="text-sm">Menu tidak ditemukan</p>
                </div>
              )}
            </div>
          </div>

          {/* Recent orders */}
          <div className="shrink-0 mt-3 border border-[var(--border)] rounded-2xl overflow-hidden bg-white">
            <div className="flex items-center gap-2 px-4 py-2.5 border-b border-[var(--border)] bg-[var(--surface-alt)]">
              <Clock className="w-3.5 h-3.5 text-[var(--text-secondary)]"/>
              <span className="text-xs font-bold text-[var(--foreground)]">Transaksi Terakhir</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <tbody className="divide-y divide-[var(--border)]">
                  {recentOrders.length===0 ? (
                    <tr><td colSpan={4} className="py-4 text-center text-[var(--text-tertiary)]">Belum ada transaksi</td></tr>
                  ) : recentOrders.slice(0,5).map(o => (
                    <tr key={o.id} className="hover:bg-[var(--muted)] transition-colors">
                      <td className="px-4 py-2.5 font-mono font-bold text-[var(--primary)]">{o.order_no}</td>
                      <td className="px-3 py-2.5 text-[var(--text-secondary)] hidden sm:table-cell">{o.cashier_name||'—'}</td>
                      <td className="px-3 py-2.5 text-right font-bold text-[var(--foreground)]">{fmtRp(o.total)}</td>
                      <td className="px-3 py-2.5 text-right text-[var(--text-tertiary)] hidden md:table-cell">{fmtDateTime(typeof o.created_at==='string'?o.created_at:new Date(o.created_at).toISOString())}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* RIGHT — Cart (desktop visible, mobile floating toggle) */}
        <div className={`
          flex flex-col border border-[var(--border)] rounded-2xl bg-white overflow-hidden shadow-sm
          xl:flex
          ${showCart ? 'fixed inset-x-3 bottom-4 top-[72px] z-[450] flex shadow-2xl' : 'hidden xl:flex'}
        `}>
          {/* Cart header */}
          <div className="flex items-center justify-between px-4 py-3 border-b border-[var(--border)] bg-[var(--surface-alt)] shrink-0">
            <div className="flex items-center gap-2">
              <ShoppingCart className="w-4 h-4 text-[var(--primary)]"/>
              <span className="font-bold text-sm text-[var(--foreground)]">Keranjang</span>
              {cartQty > 0 && <span className="size-5 bg-[var(--primary)] text-white text-[11px] font-bold rounded-full flex items-center justify-center">{cartQty}</span>}
            </div>
            <div className="flex items-center gap-2">
              {cart.length > 0 && <button onClick={()=>setCart([])} className="text-xs text-[var(--error)] font-semibold hover:opacity-70 cursor-pointer">Hapus semua</button>}
              <button onClick={()=>setShowCart(false)} className="xl:hidden size-7 flex items-center justify-center rounded-lg hover:bg-[var(--muted)] cursor-pointer">✕</button>
            </div>
          </div>

          {/* Cart items */}
          <div className="flex-1 overflow-y-auto scrollbar-hide p-3 space-y-2">
            {cart.length===0 ? (
              <div className="flex flex-col items-center justify-center h-full py-8 text-center gap-2">
                <ShoppingCart className="w-10 h-10 text-[var(--border)]"/>
                <p className="text-sm font-semibold text-[var(--text-secondary)]">Keranjang kosong</p>
                <p className="text-xs text-[var(--text-tertiary)]">Tap menu untuk menambah</p>
              </div>
            ) : cart.map(item => (
              <div key={item.menu_item_id} className="flex items-center gap-2.5 p-2.5 bg-[var(--muted)] rounded-xl">
                <span className="text-xl shrink-0">{item.emoji}</span>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-semibold text-[var(--foreground)] truncate">{item.name}</p>
                  <p className="text-[11px] text-[var(--text-tertiary)]">{fmtRp(item.price)}</p>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button onClick={()=>updateQty(item.menu_item_id,-1)}
                    className="size-6 flex items-center justify-center rounded-lg bg-white border border-[var(--border)] hover:border-[var(--error)] hover:text-[var(--error)] cursor-pointer transition-colors">
                    <Minus className="w-3 h-3"/>
                  </button>
                  <span className="w-6 text-center text-xs font-bold">{item.qty}</span>
                  <button onClick={()=>updateQty(item.menu_item_id,1)}
                    className="size-6 flex items-center justify-center rounded-lg bg-white border border-[var(--border)] hover:border-[var(--primary)] hover:text-[var(--primary)] cursor-pointer transition-colors">
                    <Plus className="w-3 h-3"/>
                  </button>
                </div>
                <div className="text-right shrink-0 min-w-[64px]">
                  <p className="text-xs font-bold text-[var(--foreground)]">{fmtRp(item.subtotal)}</p>
                  <button onClick={()=>setCart(c=>c.filter(i=>i.menu_item_id!==item.menu_item_id))}
                    className="text-[var(--error)] hover:opacity-70 cursor-pointer mt-0.5">
                    <Trash2 className="w-3 h-3"/>
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Summary + checkout */}
          <div className="border-t border-[var(--border)] p-3 space-y-3 shrink-0">
            {/* Discount */}
            <div className="flex items-center gap-2">
              <label className="text-xs text-[var(--text-secondary)] shrink-0 font-medium">Diskon (Rp)</label>
              <input type="number" min="0" value={discount} onChange={e=>setDiscount(e.target.value)}
                className="flex-1 border border-[var(--border)] rounded-xl px-3 py-1.5 text-xs text-right outline-none focus:border-[var(--primary)]"/>
            </div>

            {/* Totals */}
            <div className="space-y-1 text-xs">
              <div className="flex justify-between text-[var(--text-secondary)]"><span>Subtotal</span><span>{fmtRp(subtotal)}</span></div>
              {discountAmt > 0 && <div className="flex justify-between text-[var(--success)]"><span>Diskon</span><span>-{fmtRp(discountAmt)}</span></div>}
              <div className="flex justify-between text-[var(--text-secondary)]"><span>Pajak PPN 10%</span><span>{fmtRp(taxAmt)}</span></div>
              <div className="flex justify-between font-bold text-base pt-2 border-t border-[var(--border)] text-[var(--foreground)]">
                <span>Total</span><span className="text-[var(--primary)]">{fmtRp(total)}</span>
              </div>
            </div>

            {/* Payment method */}
            <div className="grid grid-cols-3 gap-1.5">
              {([['cash','Tunai',<Banknote key="c" className="w-3.5 h-3.5"/>],['card','Kartu',<CreditCard key="d" className="w-3.5 h-3.5"/>],['qris','QRIS',<Smartphone key="q" className="w-3.5 h-3.5"/>]] as const).map(([m,l,icon]) => (
                <button key={m} onClick={()=>setPayMethod(m)}
                  className={`flex flex-col items-center gap-1 py-2 rounded-xl border text-[11px] font-semibold cursor-pointer transition-all ${
                    payMethod===m ? 'border-[var(--primary)] bg-[var(--primary-light)] text-[var(--primary)]' : 'border-[var(--border)] text-[var(--text-secondary)] hover:border-[var(--border-hover)]'
                  }`}>
                  {icon}{l}
                </button>
              ))}
            </div>

            {/* Cash input */}
            {payMethod==='cash' && (
              <div className="space-y-2">
                <input type="number" value={amountPaid} onChange={e=>setAmountPaid(e.target.value)} placeholder={`Min. ${fmtRp(total)}`}
                  className="w-full border border-[var(--border)] rounded-xl px-3 py-2 text-sm font-bold text-right outline-none focus:border-[var(--primary)]"/>
                <div className="grid grid-cols-4 gap-1">
                  {quickAmounts.map(amt => (
                    <button key={amt} onClick={()=>setAmountPaid(amt.toString())}
                      className="py-1.5 bg-[var(--muted)] rounded-lg text-[11px] font-semibold text-[var(--text-secondary)] hover:bg-[var(--border)] cursor-pointer transition-colors">
                      {amt >= 100000 ? `${amt/1000}rb` : fmtRp(amt)}
                    </button>
                  ))}
                </div>
                {(parseFloat(amountPaid)||0) >= total && total > 0 && (
                  <div className="flex justify-between items-center p-2.5 bg-[var(--success-light)] rounded-xl">
                    <span className="text-xs font-semibold text-[var(--success-text)]">Kembalian</span>
                    <span className="font-bold text-lg text-[var(--success)]">{fmtRp(change)}</span>
                  </div>
                )}
              </div>
            )}

            {/* Pay button */}
            <button onClick={processPayment} disabled={cart.length===0||processing||!cashierId}
              className="w-full py-3.5 bg-[var(--primary)] text-white rounded-2xl font-bold text-sm hover:bg-[var(--primary-hover)] transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2">
              {processing
                ? <><div className="animate-spin w-4 h-4 border-2 border-white border-t-transparent rounded-full"/>Memproses…</>
                : <><Receipt className="w-4 h-4"/>Bayar {fmtRp(total)}</>
              }
            </button>
            {!cashierId && <p className="text-[11px] text-center text-[var(--error)] font-medium">⚠ Pilih kasir sebelum bayar</p>}
          </div>
        </div>
      </div>

      {/* Mobile floating cart button */}
      <button onClick={()=>setShowCart(true)}
        className="xl:hidden fixed bottom-[72px] right-4 z-30 bg-[var(--primary)] text-white rounded-2xl px-4 py-3 shadow-lg flex items-center gap-2.5 font-bold text-sm cursor-pointer">
        <ShoppingCart className="w-4 h-4"/>
        {cartQty > 0 && <span className="size-5 bg-white text-[var(--primary)] text-xs font-bold rounded-full flex items-center justify-center">{cartQty}</span>}
        <span>{cartQty > 0 ? `${fmtRp(total)}` : 'Keranjang'}</span>
      </button>

      {/* Success modal */}
      {successModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[500] flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl w-full max-w-xs shadow-2xl p-8 text-center scale-in">
            <div className="size-20 bg-[var(--success-light)] rounded-full flex items-center justify-center mx-auto mb-4">
              <CheckCircle className="w-10 h-10 text-[var(--success)]"/>
            </div>
            <h2 className="text-xl font-bold text-[var(--foreground)] mb-1">Pembayaran Berhasil!</h2>
            <p className="text-xs text-[var(--text-tertiary)] mb-4">Order #{successModal.orderNo}</p>
            {successModal.change > 0 && (
              <div className="bg-[var(--success-light)] rounded-2xl p-4 mb-5">
                <p className="text-xs text-[var(--success-text)]">Kembalian</p>
                <p className="text-3xl font-bold text-[var(--success)]">{fmtRp(successModal.change)}</p>
              </div>
            )}
            <button onClick={()=>setSuccessModal(null)}
              className="w-full py-3 bg-[var(--primary)] text-white rounded-2xl font-bold hover:bg-[var(--primary-hover)] cursor-pointer transition-colors">
              Transaksi Baru
            </button>
          </div>
        </div>
      )}

      {toast && <Toast message={toast.message} type={toast.type} onClose={clearToast}/>}
    </div>
  );
}
