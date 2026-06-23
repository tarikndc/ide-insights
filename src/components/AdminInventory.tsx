import React, { useState } from 'react';
import { 
  Plus, Edit, Trash2, Search, Filter, AlertTriangle, 
  Package, ChevronRight, CornerDownRight, CheckCircle2, XCircle, ArrowUpRight,
  BarChart3, RefreshCw, FileSpreadsheet, Building2
} from 'lucide-react';
import { InventoryItem, StockTransaction } from '../types';

interface AdminInventoryProps {
  items: InventoryItem[];
  transactions: StockTransaction[];
  categories: string[];
  onAddItem: (itemData: any) => Promise<void>;
  onUpdateItem: (code: string, itemData: any) => Promise<void>;
  onDeleteItem: (code: string) => Promise<void>;
  onStockIn: (stockData: { itemCode: string; quantity: number; remarks: string; reference: string }) => Promise<void>;
  onManageCategories?: () => void;
  error: string | null;
  success: string | null;
  onNavigateToReports?: (subTab: 'inventory' | 'requisitions' | 'lowstock' | 'department' | 'user' | 'carpool' | 'tickets') => void;
}

export default function AdminInventory({
  items,
  transactions,
  categories,
  onAddItem,
  onUpdateItem,
  onDeleteItem,
  onStockIn,
  onManageCategories,
  error,
  success,
  onNavigateToReports
}: AdminInventoryProps) {
  const [activeViewTab, setActiveViewTab] = useState<'catalog' | 'quick-reports'>('catalog');
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [stockLevelFilter, setStockLevelFilter] = useState('All'); // All, Low Stock, Normal
  
  // Modals / forms states
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isStockInOpen, setIsStockInOpen] = useState(false);
  
  const [editingItem, setEditingItem] = useState<InventoryItem | null>(null);
  const [stockInItem, setStockInItem] = useState<InventoryItem | null>(null);

  // Form states
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [category, setCategory] = useState('');
  const [unit, setUnit] = useState('Piece');
  const [minStock, setMinStock] = useState('10');
  const [price, setPrice] = useState('0');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState<'active' | 'inactive'>('active');
  const [initialStock, setInitialStock] = useState('0');

  // Stock-In states
  const [stockInQty, setStockInQty] = useState('');
  const [stockInRemarks, setStockInRemarks] = useState('');
  const [stockInRef, setStockInRef] = useState('');

  // Local message overrides inside modals
  const [modalError, setModalError] = useState<string | null>(null);

  // Deletion states
  const [deleteConfirmItem, setDeleteConfirmItem] = useState<InventoryItem | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const resetForm = () => {
    setCode('');
    setName('');
    setCategory(categories[0] || 'Writing Instruments');
    setUnit('Piece');
    setMinStock('10');
    setPrice('0');
    setDescription('');
    setStatus('active');
    setInitialStock('0');
    setModalError(null);
  };

  const handleOpenAdd = () => {
    resetForm();
    
    // Auto-generate item code to prevent duplicates
    let maxNum = 0;
    if (items && items.length > 0) {
      items.forEach(item => {
        const match = item.code.match(/^STN-(\d+)$/i);
        if (match) {
          const num = parseInt(match[1], 10);
          if (num > maxNum) {
            maxNum = num;
          }
        } else {
          const genericMatch = item.code.match(/[^\d](\d+)$/);
          if (genericMatch) {
            const num = parseInt(genericMatch[1], 10);
            if (num > maxNum) {
              maxNum = num;
            }
          }
        }
      });
    }
    const nextNum = maxNum + 1;
    const generatedCode = `STN-${String(nextNum).padStart(3, '0')}`;
    setCode(generatedCode);

    setIsAddOpen(true);
  };

  const handleOpenEdit = (item: InventoryItem) => {
    setEditingItem(item);
    setCode(item.code);
    setName(item.name);
    setCategory(item.category);
    setUnit(item.unit);
    setMinStock(item.minStock.toString());
    setPrice(item.price ? item.price.toString() : '0');
    setDescription(item.description);
    setStatus(item.status);
    setModalError(null);
    setIsEditOpen(true);
  };

  const handleOpenStockIn = (item: InventoryItem) => {
    setStockInItem(item);
    setStockInQty('');
    setStockInRemarks('');
    setStockInRef('PO-' + Math.floor(100000 + Math.random() * 900000));
    setModalError(null);
    setIsStockInOpen(true);
  };

  const handleAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setModalError(null);
    if (!code.trim() || !name.trim() || !minStock) {
      setModalError("Please complete all required fields.");
      return;
    }
    try {
      await onAddItem({
        code: code.trim().toUpperCase(),
        name: name.trim(),
        category,
        unit,
        minStock: parseInt(minStock),
        price: parseFloat(price || '0'),
        description,
        initialStock: parseInt(initialStock)
      });
      setIsAddOpen(false);
    } catch (err: any) {
      setModalError(err.message || 'Operation failed.');
    }
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setModalError(null);
    if (!name.trim() || !minStock || !editingItem) {
      setModalError("Please complete all required fields.");
      return;
    }
    try {
      await onUpdateItem(editingItem.code, {
        name: name.trim(),
        category,
        unit,
        minStock: parseInt(minStock),
        price: parseFloat(price || '0'),
        description,
        status
      });
      setIsEditOpen(false);
    } catch (err: any) {
      setModalError(err.message || 'Operation failed.');
    }
  };

  const handleStockInSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setModalError(null);
    if (!stockInQty || parseInt(stockInQty) <= 0 || !stockInItem) {
      setModalError("Please supply a positive quantity.");
      return;
    }
    try {
      await onStockIn({
        itemCode: stockInItem.code,
        quantity: parseInt(stockInQty),
        remarks: stockInRemarks.trim() || 'Store inventory replenishment.',
        reference: stockInRef.trim()
      });
      setIsStockInOpen(false);
    } catch (err: any) {
      setModalError(err.message || 'Restock failed.');
    }
  };

  const handleDelete = (item: InventoryItem) => {
    setDeleteConfirmItem(item);
    setDeleteError(null);
  };

  const handleConfirmDelete = async () => {
    if (!deleteConfirmItem) return;
    try {
      await onDeleteItem(deleteConfirmItem.code);
      setDeleteConfirmItem(null);
    } catch (err: any) {
      setDeleteError(err.message || 'Deletion failed.');
    }
  };

  // Filter computations
  const filteredItems = items.filter(i => {
    const matchesSearch = i.name.toLowerCase().includes(search.toLowerCase()) || 
                          i.code.toLowerCase().includes(search.toLowerCase()) || 
                          (i.description && i.description.toLowerCase().includes(search.toLowerCase()));
    
    const matchesCategory = categoryFilter === 'All' || i.category === categoryFilter;
    
    let matchesStock = true;
    if (stockLevelFilter === 'Low Stock') {
      matchesStock = i.currentStock < i.minStock;
    } else if (stockLevelFilter === 'Normal') {
      matchesStock = i.currentStock >= i.minStock;
    }

    return matchesSearch && matchesCategory && matchesStock;
  });

  // Memoized aggregations for in-module reports
  const categoriesCounts = React.useMemo(() => {
    const counts: Record<string, number> = {};
    items.forEach(i => {
      counts[i.category] = (counts[i.category] || 0) + 1;
    });
    return Object.entries(counts).map(([cat, count]) => ({ cat, count })).sort((a,b) => b.count - a.count);
  }, [items]);

  const criticalItems = React.useMemo(() => {
    return items.filter(i => i.currentStock < i.minStock)
      .slice(0, 5)
      .sort((a, b) => (a.currentStock / (a.minStock || 1)) - (b.currentStock / (b.minStock || 1)));
  }, [items]);

  const totalStockValue = React.useMemo(() => {
    return items.reduce((sum, item) => sum + (item.currentStock * (item.price || 0)), 0);
  }, [items]);

  const filteredInTransactions = React.useMemo(() => {
    return transactions.filter(t => t.type === 'IN').slice(0, 10);
  }, [transactions]);

  return (
    <div className="space-y-6">
      {/* Top Banner Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-4 rounded-xl border border-gray-100 shadow-sm">
        <div>
          <h2 className="text-lg font-bold text-gray-800 flex items-center gap-2">
            <Package className="w-5 h-5 text-emerald-600" />
            Resource & Supply Catalog
          </h2>
          <p className="text-xs text-gray-500 mt-1">Manage office supply items, categories, and fulfill restock entries.</p>
        </div>
        <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap">
          {onManageCategories && (
            <button
              onClick={onManageCategories}
              className="inline-flex items-center gap-1.5 bg-white hover:bg-gray-50 text-gray-700 px-3.5 py-2 border border-gray-300 rounded-lg font-medium text-sm transition-colors cursor-pointer"
            >
              ⚙️ Manage Categories
            </button>
          )}
          <button
            onClick={handleOpenAdd}
            className="inline-flex items-center gap-1.5 bg-[#004851] hover:bg-[#00363d] text-white px-4 py-2 rounded-lg font-medium text-sm transition-colors cursor-pointer shrink-0"
          >
            <Plus className="w-4 h-4" /> Add New Item
          </button>
        </div>
      </div>

      {/* Sub-View Navigation Tabs */}
      <div className="flex border-b border-gray-150 p-0.5 bg-slate-50 rounded-lg max-w-sm">
        <button
          onClick={() => setActiveViewTab('catalog')}
          className={`flex-1 text-center py-1.5 font-bold text-xs rounded-md cursor-pointer transition-all flex items-center justify-center gap-1.5 ${
            activeViewTab === 'catalog' ? 'bg-white text-emerald-700 shadow-xs' : 'text-gray-655 hover:text-gray-800'
          }`}
        >
          <Package className="w-3.5 h-3.5" /> Supply Catalog
        </button>
        <button
          onClick={() => setActiveViewTab('quick-reports')}
          className={`flex-1 text-center py-1.5 font-bold text-xs rounded-md cursor-pointer transition-all flex items-center justify-center gap-1.5 ${
            activeViewTab === 'quick-reports' ? 'bg-white text-[#004851] shadow-xs' : 'text-gray-655 hover:text-gray-800'
          }`}
        >
          <BarChart3 className="w-3.5 h-3.5 text-[#f37021]" /> Live Reports & Logs
        </button>
      </div>

      {activeViewTab === 'catalog' ? (
        <>
          {/* Grid of Catalog filters & Search */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 bg-white p-4 rounded-xl border border-gray-100 shadow-sm">
            {/* Search */}
            <div className="relative md:col-span-2">
              <Search className="absolute left-3 top-3 w-4 h-4 text-gray-400" />
              <input
                type="text"
                placeholder="Search by Code, Item Name or details..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-9 pr-4 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
              />
            </div>

            {/* Category Filter */}
            <div className="relative">
              <Filter className="absolute left-3 top-3 w-4 h-4 text-gray-400" />
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="w-full pl-9 pr-3 py-2 border border-gray-200 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent cursor-pointer appearance-none"
              >
                <option value="All">All Categories ({categories.length})</option>
                {categories.map(cat => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            </div>

            {/* Stock Status Filter */}
            <div className="relative">
              <AlertTriangle className="absolute left-3 top-3 w-4 h-4 text-gray-400" />
              <select
                value={stockLevelFilter}
                onChange={(e) => setStockLevelFilter(e.target.value)}
                className="w-full pl-9 pr-3 py-2 border border-gray-200 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent cursor-pointer appearance-none"
              >
                <option value="All">All Stock Levels</option>
                <option value="Low Stock">⚠️ Below Safety Level</option>
                <option value="Normal">✓ Safe Stock Levels</option>
              </select>
            </div>
          </div>

          {/* Global notices */}
          {error && <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-lg text-sm font-medium">{error}</div>}
          {success && <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-700 rounded-lg text-sm font-medium">{success}</div>}

          {/* Catalog Table */}
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-gray-50 border-b border-gray-100">
                    <th className="px-6 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-wider font-mono">Code</th>
                    <th className="px-6 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-wider">Item Details</th>
                    <th className="px-6 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-wider">Category</th>
                    <th className="px-6 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-wider text-center">Safety Level</th>
                    <th className="px-6 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-wider text-center">Current Stock</th>
                    <th className="px-6 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-wider text-center">Status</th>
                    <th className="px-6 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-wider text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50 text-sm">
                  {filteredItems.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="px-6 py-10 text-center text-gray-400">
                        No items match the filter settings. Create or adapt search words.
                      </td>
                    </tr>
                  ) : (
                    filteredItems.map((item) => {
                      const isLow = item.currentStock < item.minStock;
                      return (
                        <tr key={item.code} className="hover:bg-gray-50/50 transition-colors">
                          <td className="px-6 py-4 font-mono font-bold text-gray-700 text-xs">{item.code}</td>
                          <td className="px-6 py-4">
                            <div>
                              <div className="font-semibold text-gray-800">{item.name}</div>
                              {item.description && (
                                <div className="text-xs text-gray-400 mt-0.5 line-clamp-1 max-w-sm">{item.description}</div>
                              )}
                            </div>
                          </td>
                          <td className="px-6 py-4">
                            <span className="inline-flex bg-slate-50 text-slate-700 text-xs px-2.5 py-0.5 rounded-full border border-slate-100 font-medium">
                              {item.category}
                            </span>
                          </td>
                          <td className="px-6 py-4 text-center font-mono text-gray-500">{item.minStock} {item.unit}</td>
                          <td className="px-6 py-4">
                            <div className="flex justify-center items-center">
                              <span className={`inline-flex items-center gap-1.5 font-bold font-mono px-3 py-1 rounded-full text-xs ${
                                isLow 
                                  ? 'bg-rose-50 text-rose-800 border border-rose-100 animate-pulse' 
                                  : 'bg-emerald-50 text-emerald-800 border border-emerald-100'
                              }`}>
                                {isLow && <AlertTriangle className="w-3.5 h-3.5 text-rose-600 shrink-0" />}
                                {item.currentStock} {item.unit}
                              </span>
                            </div>
                          </td>
                          <td className="px-6 py-4">
                            <div className="flex justify-center">
                              <span className={`inline-flex items-center gap-1 text-[10px] h-5 px-2 rounded font-semibold uppercase tracking-wider ${
                                item.status === 'active' 
                                  ? 'bg-green-100 text-green-700' 
                                  : 'bg-gray-100 text-gray-500'
                              }`}>
                                {item.status}
                              </span>
                            </div>
                          </td>
                          <td className="px-6 py-4 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                onClick={() => handleOpenStockIn(item)}
                                title="Add stock entry (Restock)"
                                className="bg-emerald-50 hover:bg-emerald-100 text-emerald-700 px-2 py-1 rounded border border-emerald-100 text-xs cursor-pointer inline-flex items-center gap-1 transition-colors font-medium"
                              >
                                <ArrowUpRight className="w-3.5 h-3.5" /> Stock In
                              </button>
                              <button
                                onClick={() => handleOpenEdit(item)}
                                title="Edit stationery details"
                                className="text-gray-500 hover:text-emerald-600 p-1 rounded hover:bg-gray-100 border border-transparent hover:border-gray-100 cursor-pointer transition-colors"
                              >
                                <Edit className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => handleDelete(item)}
                                title="Delete stationery"
                                className="text-gray-400 hover:text-rose-600 p-1 rounded hover:bg-gray-100 border border-transparent hover:border-gray-100 cursor-pointer transition-colors"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      ) : (
        /* IN-MODULE REPORTS PANEL */
        <div className="space-y-6 animate-fade-in text-xs font-sans">
          
          {/* KPI Summary Rows */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            
            <div className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm flex items-center gap-3">
              <div className="p-3 bg-emerald-50 rounded-lg text-emerald-600 shrink-0">
                <Package className="w-5 h-5 text-[#f37021]" />
              </div>
              <div>
                <span className="text-[10px] text-gray-400 font-mono block uppercase">Total Catalog Items</span>
                <strong className="text-gray-800 text-lg font-mono">{items.length} Items</strong>
              </div>
            </div>

            <div className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm flex items-center gap-3">
              <div className="p-3 bg-teal-50 rounded-lg text-[#004851] shrink-0">
                <CheckCircle2 className="w-5 h-5" />
              </div>
              <div>
                <span className="text-[10px] text-gray-400 font-mono block uppercase">In Safe Levels</span>
                <strong className="text-emerald-700 text-lg font-mono">
                  {items.filter(i => i.currentStock >= i.minStock).length} Available
                </strong>
              </div>
            </div>

            <div className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm flex items-center gap-3">
              <div className="p-3 bg-rose-50 rounded-lg text-rose-600 shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <span className="text-[10px] text-gray-400 font-mono block uppercase">Critical Warnings</span>
                <strong className={`text-lg font-mono ${items.filter(i => i.currentStock < i.minStock).length > 0 ? 'text-rose-600 animate-pulse font-bold' : 'text-gray-600'}`}>
                  {items.filter(i => i.currentStock < i.minStock).length} Items Low
                </strong>
              </div>
            </div>

            <div className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm flex items-center gap-3">
              <div className="p-3 bg-amber-50 rounded-lg text-amber-600 shrink-0">
                <Building2 className="w-5 h-5 text-emerald-700" />
              </div>
              <div>
                <span className="text-[10px] text-gray-400 font-mono block uppercase">Total Store Asset Value</span>
                <strong className="text-gray-800 text-lg font-mono">
                  BDT {totalStockValue.toLocaleString()}
                </strong>
              </div>
            </div>

          </div>

          {/* Core Analytics Split Panel */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            
            {/* 1. Category Distribution bar charts */}
            <div className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm space-y-4">
              <h3 className="font-bold text-gray-850 text-sm flex items-center gap-2 text-[#004851]">
                <FileSpreadsheet className="w-4 h-4 text-[#f37021]" />
                Supply Categories Stock Breakdown
              </h3>
              
              {categoriesCounts.length === 0 ? (
                <p className="text-xs text-gray-400 italic">No supply categories populated yet.</p>
              ) : (
                <div className="space-y-3.5">
                  {categoriesCounts.map((item, idx) => {
                    const totalItems = items.length || 1;
                    const pct = Math.round((item.count / totalItems) * 100);
                    return (
                      <div key={idx} className="space-y-1">
                        <div className="flex justify-between items-center text-xs">
                          <span className="font-bold text-gray-700">{item.cat}</span>
                          <span className="text-gray-500 font-mono font-bold">{item.count} items ({pct}%)</span>
                        </div>
                        <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                          <div className="bg-gradient-to-r from-[#004851] to-emerald-600 h-full rounded-full transition-all duration-300" style={{ width: `${pct}%` }}></div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* 2. Low Stock Alerts Card */}
            <div className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm space-y-4">
              <h3 className="font-bold text-gray-850 text-sm flex items-center gap-2 text-[#004851]">
                <AlertTriangle className="w-4 h-4 text-rose-500" />
                Critical Reorder Warning List
              </h3>

              {criticalItems.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-8 text-center bg-emerald-50/30 rounded-lg p-4 border border-emerald-100/50">
                  <span className="text-lg">✨</span>
                  <span className="text-emerald-800 font-bold mt-1">Excellent! All stock is fully balanced.</span>
                  <p className="text-[10px] text-gray-400 mt-1">No stationery items are currently below the safety replenishment minimums.</p>
                </div>
              ) : (
                <div className="space-y-3">
                  <p className="text-[10.5px] text-gray-400 leading-relaxed">The following items are running low and require restock replenishment:</p>
                  <div className="divide-y divide-gray-50">
                    {criticalItems.map((item, idx) => (
                      <div key={idx} className="py-2.5 flex items-center justify-between text-xs hover:bg-slate-50/50">
                        <div>
                          <strong className="text-gray-850 text-[11px] font-semibold">{item.name}</strong>
                          <div className="font-mono text-[9px] text-[#004851] font-bold mt-0.5">{item.code} • {item.category}</div>
                        </div>
                        <div className="text-right">
                          <span className="inline-flex items-center gap-1 font-bold text-[#f37021] bg-orange-50 border border-orange-100/60 px-2 py-0.5 rounded font-mono text-[10.5px] animate-pulse">
                            {item.currentStock} / {item.minStock} {item.unit}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

          </div>

          {/* 3. Recent Replenishments Log entries */}
          <div className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm space-y-4">
            <h3 className="font-bold text-gray-850 text-sm flex items-center gap-2 text-[#004851]">
              <RefreshCw className="w-4 h-4 text-[#f37021] animate-spin-slow" />
              Latest Inbound Replenishment Transactions (Stock-In Ledger)
            </h3>

            {filteredInTransactions.length === 0 ? (
              <p className="text-xs text-gray-400 italic text-center py-6">No inbound stock replenishment sessions registered yet.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 border-b border-gray-100 text-gray-500 uppercase font-mono text-[9px] tracking-wider whitespace-nowrap">
                      <th className="px-4 py-2">Date & Operator</th>
                      <th className="px-4 py-2">Item Code</th>
                      <th className="px-4 py-2">PO Reference</th>
                      <th className="px-4 py-2 text-right">Qty restocked</th>
                      <th className="px-4 py-2">Inbound Remarks / Audit Comment</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50 font-sans">
                    {filteredInTransactions.map((tx) => (
                      <tr key={tx.id} className="hover:bg-slate-50/40">
                        <td className="px-4 py-2.5">
                          <div className="font-bold text-gray-700">{new Date(tx.date).toLocaleDateString()}</div>
                          <div className="text-[10px] text-gray-400">{tx.user || 'System Admin'}</div>
                        </td>
                        <td className="px-4 py-2.5 font-mono text-xs font-bold text-[#004851]">{tx.itemCode}</td>
                        <td className="px-4 py-2.5 font-mono text-gray-500 text-[10.5px] font-bold">{tx.reference || 'INITIAL'}</td>
                        <td className="px-4 py-2.5 text-right font-mono font-bold text-emerald-700">
                          + {tx.quantity} units
                        </td>
                        <td className="px-4 py-2.5 text-gray-505 italic max-w-xs truncate" title={tx.remarks}>
                          "{tx.remarks || 'Replenished'}"
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Centralized report CTA */}
          {onNavigateToReports && (
            <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="text-left">
                <h4 className="font-bold text-[#004851] text-[11px] uppercase tracking-wider font-mono">Consolidated Store Print & CSV Audit Ledgers</h4>
                <p className="text-[10px] text-gray-450 mt-1">Ready to inspect department-wide store consumption, user consumption lists, monthly requisitions output, and prepare printable spreadsheets?</p>
              </div>
              <button
                onClick={() => onNavigateToReports('inventory')}
                className="inline-flex items-center gap-1 bg-[#004851] text-white hover:bg-[#003c44] font-bold text-xs px-3.5 py-2 rounded-lg cursor-pointer transition-all shadow-xs shrink-0"
              >
                Open Central Analytics Dashboard →
              </button>
            </div>
          )}

        </div>
      )}

      {/* -----------------------------------------------------------
          MODAL: ADD STATIONERY
         ----------------------------------------------------------- */}
      {isAddOpen && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl shadow-2xl border border-gray-100 max-w-lg w-full max-h-[90vh] overflow-y-auto animate-in scale-in duration-200">
            <div className="flex items-center justify-between p-4 border-b border-gray-100">
              <h3 className="font-bold text-gray-800 text-base">Create Resource Item</h3>
              <button onClick={() => setIsAddOpen(false)} className="text-gray-400 hover:text-gray-600 p-1 text-sm font-semibold cursor-pointer">✕</button>
            </div>
            
            <form onSubmit={handleAddSubmit} className="p-4 space-y-4 text-sm">
              {modalError && <div className="p-2 bg-rose-50 border border-rose-100 text-rose-700 rounded font-medium text-xs">{modalError}</div>}
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">Item Code <span className="text-xs text-gray-400 font-normal">(Auto-generated)</span></label>
                  <input
                    type="text"
                    disabled
                    value={code}
                    className="w-full p-2 border border-gray-200 bg-gray-50 text-gray-500 rounded-lg text-sm font-mono cursor-not-allowed"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">Item Name <span className="text-rose-500">*</span></label>
                  <input
                    type="text"
                    required
                    placeholder="E.g., Pilot G2 Pens"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full p-2 border border-gray-200 rounded-lg text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">Category <span className="text-rose-500">*</span></label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full p-2 border border-gray-200 rounded-lg text-sm bg-white cursor-pointer"
                  >
                    {categories.map(cat => (
                      <option key={cat} value={cat}>{cat}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">Unit of Measure <span className="text-rose-500">*</span></label>
                  <input
                    type="text"
                    required
                    placeholder="E.g., Box of 12, Piece, Pack"
                    value={unit}
                    onChange={(e) => setUnit(e.target.value)}
                    className="w-full p-2 border border-gray-200 rounded-lg text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">Min Stock Level <span className="text-rose-500">*</span></label>
                  <input
                    type="number"
                    required
                    min="0"
                    value={minStock}
                    onChange={(e) => setMinStock(e.target.value)}
                    className="w-full p-2 border border-gray-200 rounded-lg text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">Initial Stock <span className="text-xs text-gray-400 font-normal">(Receiving)</span></label>
                  <input
                    type="number"
                    min="0"
                    value={initialStock}
                    onChange={(e) => setInitialStock(e.target.value)}
                    className="w-full p-2 border border-gray-200 rounded-lg text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Description</label>
                <textarea
                  placeholder="Specify brand name, box dimensions, ink color or specifications..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full p-2 border border-gray-200 rounded-lg text-sm h-16 resize-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setIsAddOpen(false)}
                  className="px-4 py-2 border border-gray-200 hover:bg-gray-50 text-gray-600 rounded-lg font-medium cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-[#004851] hover:bg-[#00363d] text-white rounded-lg font-medium cursor-pointer"
                >
                  Add Item to Catalog
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* -----------------------------------------------------------
          MODAL: EDIT DETAILS
         ----------------------------------------------------------- */}
      {isEditOpen && editingItem && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl shadow-2xl border border-gray-100 max-w-lg w-full max-h-[90vh] overflow-y-auto animate-in scale-in duration-200">
            <div className="flex items-center justify-between p-4 border-b border-gray-100">
              <h3 className="font-bold text-gray-800 text-base">Edit {editingItem.code} Details</h3>
              <button onClick={() => setIsEditOpen(false)} className="text-gray-400 hover:text-gray-600 p-1 text-sm font-semibold cursor-pointer">✕</button>
            </div>
            
            <form onSubmit={handleEditSubmit} className="p-4 space-y-4 text-sm">
              {modalError && <div className="p-2 bg-rose-50 border border-rose-100 text-rose-700 rounded font-medium text-xs">{modalError}</div>}
              
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Item Code <span className="text-xs text-gray-400 font-normal">(Non-editable unique code)</span></label>
                <input
                  type="text"
                  disabled
                  value={editingItem.code}
                  className="w-full p-2 border border-gray-200 bg-gray-50 rounded-lg text-sm font-mono text-gray-500 uppercase"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Item Name <span className="text-rose-500">*</span></label>
                <input
                  type="text"
                  required
                  placeholder="E.g., Pilot G2 Pens"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full p-2 border border-gray-200 rounded-lg text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">Category <span className="text-rose-500">*</span></label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full p-2 border border-gray-200 rounded-lg text-sm bg-white cursor-pointer"
                  >
                    {categories.map(cat => (
                      <option key={cat} value={cat}>{cat}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">Unit of Measure <span className="text-rose-500">*</span></label>
                  <input
                    type="text"
                    required
                    placeholder="E.g., Box of 12, Pack"
                    value={unit}
                    onChange={(e) => setUnit(e.target.value)}
                    className="w-full p-2 border border-gray-200 rounded-lg text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">Safety Level (Min) <span className="text-rose-500">*</span></label>
                  <input
                    type="number"
                    required
                    min="0"
                    value={minStock}
                    onChange={(e) => setMinStock(e.target.value)}
                    className="w-full p-2 border border-gray-250 rounded-lg text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">Alert Status <span className="text-rose-500">*</span></label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as any)}
                    className="w-full p-2 border border-gray-200 rounded-lg text-sm bg-white cursor-pointer"
                  >
                    <option value="active">Active (Visible)</option>
                    <option value="inactive">Inactive (Hidden)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Description</label>
                <textarea
                  placeholder="Details..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full p-2 border border-gray-200 rounded-lg text-sm h-16 resize-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setIsEditOpen(false)}
                  className="px-4 py-2 border border-gray-200 hover:bg-gray-50 text-gray-600 rounded-lg font-medium cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-[#004851] hover:bg-[#00363d] text-white rounded-lg font-medium cursor-pointer"
                >
                  Save Modifications
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* -----------------------------------------------------------
          MODAL: ADD STOCK ENTRY (STOCK IN)
         ----------------------------------------------------------- */}
      {isStockInOpen && stockInItem && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl shadow-2xl border border-gray-100 max-w-md w-full animate-in scale-in duration-200">
            <div className="flex items-center justify-between p-4 border-b border-gray-100">
              <div>
                <h3 className="font-bold text-gray-800 text-sm">Restock Entry (Stock IN)</h3>
                <span className="text-xs text-emerald-600 font-mono font-semibold block mt-0.5">{stockInItem.code} - {stockInItem.name}</span>
              </div>
              <button onClick={() => setIsStockInOpen(false)} className="text-gray-400 hover:text-gray-600 p-1 text-sm font-semibold cursor-pointer">✕</button>
            </div>
            
            <form onSubmit={handleStockInSubmit} className="p-4 space-y-4 text-sm">
              {modalError && <div className="p-2 bg-rose-50 border border-rose-100 text-rose-700 rounded font-medium text-xs">{modalError}</div>}
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">Current Stock Level</label>
                  <input
                    type="text"
                    disabled
                    value={`${stockInItem.currentStock} ${stockInItem.unit}`}
                    className="w-full p-2 border border-gray-200 bg-gray-50 text-gray-500 rounded-lg text-xs font-semibold font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">Quantity Received <span className="text-rose-500">*</span></label>
                  <input
                    type="number"
                    required
                    min="1"
                    placeholder="E.g., 50"
                    value={stockInQty}
                    onChange={(e) => setStockInQty(e.target.value)}
                    className="w-full p-2 border border-gray-200 rounded-lg text-sm font-semibold font-mono"
                    autoFocus
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Reference / PO Code</label>
                <input
                  type="text"
                  required
                  placeholder="E.g., PO-102934"
                  value={stockInRef}
                  onChange={(e) => setStockInRef(e.target.value)}
                  className="w-full p-2 border border-gray-200 rounded-lg text-sm font-mono text-gray-700"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Store Receiving Remarks</label>
                <textarea
                  placeholder="E.g., Delivered via supplier FedEx. Inspected and approved."
                  value={stockInRemarks}
                  onChange={(e) => setStockInRemarks(e.target.value)}
                  className="w-full p-2 border border-gray-200 rounded-lg text-sm h-16 resize-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setIsStockInOpen(false)}
                  className="px-4 py-2 border border-gray-200 hover:bg-gray-50 text-gray-600 rounded-lg font-medium cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-[#004851] hover:bg-[#00363d] text-white rounded-lg font-medium cursor-pointer inline-flex items-center gap-1.5"
                >
                  Save stock transaction & update math
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* -----------------------------------------------------------
          MODAL: CONFIRM DELETE STATIONERY ITEM
         ----------------------------------------------------------- */}
      {deleteConfirmItem && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-in fade-in duration-150 text-xs">
          <div className="bg-white rounded-xl shadow-2xl border border-gray-100 max-w-sm w-full overflow-hidden text-left">
            <div className="px-4 py-3 bg-[#004851] text-white flex items-center gap-2">
              <span className="font-bold text-xs uppercase tracking-wider font-mono">Retire Stationery Item?</span>
            </div>
            
            <div className="p-4 space-y-4">
              {deleteError && (
                <div className="p-2 bg-rose-50 border border-rose-100 text-rose-700 rounded text-xs">
                  {deleteError}
                </div>
              )}
              
              <p className="text-gray-600 leading-relaxed font-medium">
                Are you absolutely sure you want to retire <strong>{deleteConfirmItem.name}</strong> ({deleteConfirmItem.code})? This will delete all registered inventory values and historical ledger counts of this item.
              </p>
              
              <div className="flex items-center justify-end gap-2 pt-2 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setDeleteConfirmItem(null)}
                  className="px-3 py-1.5 border border-gray-200 hover:bg-gray-50 text-gray-700 font-bold rounded text-[10px] uppercase tracking-wider cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleConfirmDelete}
                  className="px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded text-[10px] uppercase tracking-wider cursor-pointer"
                >
                  Retire & Delete
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
