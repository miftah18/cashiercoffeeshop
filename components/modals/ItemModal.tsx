'use client';
import { useState, useEffect } from 'react';
import { X } from 'lucide-react';
import { DBInventoryItem, DBCategory, DBSupplier } from '@/types/db';
import { apiFetch, apiPost, apiPut } from '@/lib/api';
import { useToast } from '@/components/Toast';

interface ItemModalProps {
  item: DBInventoryItem | null;
  onClose: () => void;
  onSaved: (msg: string) => void;
}

export function ItemModal({ item, onClose, onSaved }: ItemModalProps) {
  const [categories, setCategories] = useState<DBCategory[]>([]);
  const [suppliers, setSuppliers] = useState<DBSupplier[]>([]);
  const [loading, setLoading] = useState(false);
  const { showToast } = useToast();

  const [form, setForm] = useState({
    name: '', category_id: '', unit: 'kg', stock: '', min_stock: '', max_stock: '', cost: '', supplier_id: '', expiry: '', notes: '',
  });

  useEffect(() => {
    async function load() {
      const [cats, sups] = await Promise.all([
        apiFetch<DBCategory[]>('/api/categories'),
        apiFetch<DBSupplier[]>('/api/suppliers'),
      ]);
      setCategories(cats);
      setSuppliers(sups);
    }
    load().catch(e => console.error('[v0] Error loading categories/suppliers:', e));
  }, []);

  useEffect(() => {
    if (item) {
      setForm({
        name: item.name,
        category_id: String(item.category_id || ''),
        unit: item.unit,
        stock: String(item.stock),
        min_stock: String(item.min_stock),
        max_stock: String(item.max_stock),
        cost: String(item.cost),
        supplier_id: item.supplier_id ? String(item.supplier_id) : '',
        expiry: item.expiry,
        notes: item.notes,
      });
    }
  }, [item]);

  function set(field: string, value: string) {
    setForm((f) => ({ ...f, [field]: value }));
  }

  async function save() {
    if (!form.name.trim() || !form.category_id) {
      showToast('Nama dan kategori wajib diisi', 'error');
      return;
    }

    setLoading(true);
    const data = {
      name: form.name.trim(),
      category_id: form.category_id ? parseInt(form.category_id) : null,
      unit: form.unit,
      stock: parseFloat(form.stock) || 0,
      min_stock: parseFloat(form.min_stock) || 0,
      max_stock: parseFloat(form.max_stock) || 100,
      cost: parseFloat(form.cost) || 0,
      supplier_id: form.supplier_id ? parseInt(form.supplier_id) : null,
      expiry: form.expiry,
      notes: form.notes,
    };

    try {
      if (item) {
        await apiPut('/api/inventory', { id: item.id, ...data });
        onSaved('Item berhasil diupdate');
      } else {
        await apiPost('/api/inventory', data);
        onSaved('Item berhasil ditambahkan');
      }
      onClose();
    } catch (e: unknown) {
      showToast((e as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-[500] flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl w-full max-w-lg shadow-2xl overflow-hidden fade-in">
        <div className="flex items-center justify-between p-6 border-b border-[#E8EAED]">
          <h2 className="font-bold text-xl text-[#080C1A]">{item ? 'Edit Item' : 'Add Inventory Item'}</h2>
          <button onClick={onClose} className="size-9 flex items-center justify-center rounded-xl hover:bg-[#EFF2F7] transition-all cursor-pointer">
            <X className="w-5 h-5 text-[#6A7686]" />
          </button>
        </div>
        <div className="p-6 space-y-4 overflow-y-auto max-h-[70vh]">
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2">
              <Label>Item Name *</Label>
              <Input placeholder="e.g. Arabica Coffee Beans" value={form.name} onChange={(v) => set('name', v)} disabled={loading} />
            </div>
            <div>
              <Label>Category *</Label>
              <select value={form.category_id} onChange={(e) => set('category_id', e.target.value)} disabled={loading} className={selectCls}>
                <option value="">Select category</option>
                {categories.map((c) => <option key={c.id} value={c.id}>{c.icon} {c.name}</option>)}
              </select>
            </div>
            <div>
              <Label>Unit</Label>
              <select value={form.unit} onChange={(e) => set('unit', e.target.value)} disabled={loading} className={selectCls}>
                {['kg','g','liter','ml','pcs','box','pack','bottle','sachet'].map((u) => <option key={u}>{u}</option>)}
              </select>
            </div>
            <div>
              <Label>Current Stock *</Label>
              <Input type="number" placeholder="0" value={form.stock} onChange={(v) => set('stock', v)} disabled={loading} />
            </div>
            <div>
              <Label>Min Stock (Reorder)</Label>
              <Input type="number" placeholder="10" value={form.min_stock} onChange={(v) => set('min_stock', v)} disabled={loading} />
            </div>
            <div>
              <Label>Max Stock</Label>
              <Input type="number" placeholder="100" value={form.max_stock} onChange={(v) => set('max_stock', v)} disabled={loading} />
            </div>
            <div>
              <Label>Unit Cost (Rp)</Label>
              <Input type="number" placeholder="0" value={form.cost} onChange={(v) => set('cost', v)} disabled={loading} />
            </div>
            <div className="col-span-2">
              <Label>Supplier</Label>
              <select value={form.supplier_id} onChange={(e) => set('supplier_id', e.target.value)} disabled={loading} className={selectCls}>
                <option value="">None</option>
                {suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </div>
            <div className="col-span-2">
              <Label>Expiry Date</Label>
              <input type="date" value={form.expiry} onChange={(e) => set('expiry', e.target.value)} disabled={loading} className={inputCls} />
            </div>
            <div className="col-span-2">
              <Label>Notes</Label>
              <textarea rows={2} value={form.notes} onChange={(e) => set('notes', e.target.value)} disabled={loading}
                placeholder="Optional notes..."
                className="w-full border border-[#E8EAED] rounded-xl px-4 py-2.5 text-sm outline-none focus:border-[#165DFF] transition-all resize-none disabled:opacity-50 disabled:cursor-not-allowed" />
            </div>
          </div>
        </div>
        <div className="p-6 border-t border-[#E8EAED] flex justify-end gap-3">
          <button onClick={onClose} disabled={loading} className="px-6 py-2.5 ring-1 ring-[#E8EAED] rounded-full font-semibold text-sm hover:ring-[#165DFF] transition-all cursor-pointer disabled:opacity-50">Cancel</button>
          <button onClick={save} disabled={loading} className="px-6 py-2.5 bg-[#165DFF] text-white rounded-full font-bold text-sm hover:bg-[#0E4BD9] transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed">{loading ? 'Saving...' : 'Save Item'}</button>
        </div>
      </div>
    </div>
  );
}

const inputCls = 'w-full border border-[#E8EAED] rounded-xl px-4 py-2.5 text-sm outline-none focus:border-[#165DFF] transition-all disabled:opacity-50 disabled:cursor-not-allowed';
const selectCls = `${inputCls} bg-white cursor-pointer disabled:cursor-not-allowed`;

function Label({ children }: { children: React.ReactNode }) {
  return <label className="block text-sm font-semibold text-[#080C1A] mb-1.5">{children}</label>;
}

function Input({ placeholder, value, onChange, type = 'text', disabled = false }: { placeholder?: string; value: string; onChange: (v: string) => void; type?: string; disabled?: boolean }) {
  return <input type={type} placeholder={placeholder} value={value} onChange={(e) => onChange(e.target.value)} disabled={disabled} className={inputCls} />;
}
