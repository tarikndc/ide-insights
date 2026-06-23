import React, { useState } from 'react';
import { 
  Plus, ShoppingCart, Search, Filter, Trash2, Calendar, ClipboardList, 
  Clock, CheckCircle, AlertTriangle, XCircle, Info, ChevronRight, CornerDownRight, MessageSquare, AlertCircle, Printer, ExternalLink
} from 'lucide-react';
import { InventoryItem, Requisition, RequisitionItem } from '../types';

interface UserRequisitionsProps {
  inventory: InventoryItem[];
  requisitions: Requisition[];
  onSubmitRequisition: (items: { itemCode: string; requestedQty: number }[], remarks: string) => Promise<void>;
  categories: string[];
}

export default function UserRequisitions({
  inventory,
  requisitions,
  onSubmitRequisition,
  categories
}: UserRequisitionsProps) {
  // Navigation tabs: 'create' or 'history'
  const [activeTab, setActiveTab] = useState<'create' | 'history'>('create');
  
  // Create tab states
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  
  // Selection Cart: Map of itemCode -> quantity
  const [cart, setCart] = useState<Record<string, number>>({});
  const [remarks, setRemarks] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Auto-clear local notification messages once the action is completed
  React.useEffect(() => {
    if (success) {
      const timer = setTimeout(() => {
        setSuccess(null);
      }, 4000);
      return () => clearTimeout(timer);
    }
  }, [success]);

  React.useEffect(() => {
    if (error) {
      const timer = setTimeout(() => {
        setError(null);
      }, 4000);
      return () => clearTimeout(timer);
    }
  }, [error]);

  // History tab details modal
  const [viewingDetailReq, setViewingDetailReq] = useState<Requisition | null>(null);

  // Print support in sandboxed iframe environments
  const [showPrintModal, setShowPrintModal] = useState(false);
  const [copied, setCopied] = useState(false);
  const isIframe = typeof window !== 'undefined' && window.self !== window.top;

  // Cart helper functions
  const addToCart = (itemCode: string) => {
    setCart(prev => ({
      ...prev,
      [itemCode]: (prev[itemCode] || 0) + 1
    }));
    setSuccess(null);
  };

  const updateCartQty = (itemCode: string, qty: number) => {
    if (qty <= 0) {
      removeFromCart(itemCode);
      return;
    }
    setCart(prev => ({
      ...prev,
      [itemCode]: qty
    }));
  };

  const removeFromCart = (itemCode: string) => {
    setCart(prev => {
      const copy = { ...prev };
      delete copy[itemCode];
      return copy;
    });
  };

  const clearCart = () => {
    setCart({});
    setRemarks('');
  };

  const handleCartSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    const cartEntries = Object.entries(cart);
    if (cartEntries.length === 0) {
      setError("Your requisition cart is empty. Please select resource items.");
      return;
    }

    setSubmitting(true);
    try {
      const itemsPayload = cartEntries.map(([code, qty]) => ({
        itemCode: code,
        requestedQty: qty as number
      }));

      await onSubmitRequisition(itemsPayload, remarks);
      setCart({});
      setRemarks('');
      setSuccess("Your requisition request has been successfully created and queued for manager review.");
      // Auto-slide to history
      setTimeout(() => {
        setActiveTab('history');
      }, 1500);
    } catch (err: any) {
      setError(err.message || 'Submission failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const filteredCatalog = inventory.filter(i => {
    const matchesSearch = i.name.toLowerCase().includes(search.toLowerCase()) || 
                          i.code.toLowerCase().includes(search.toLowerCase());
    const matchesCategory = categoryFilter === 'All' || i.category === categoryFilter;
    return matchesSearch && matchesCategory;
  });

  const cartItemsCount = Object.values(cart).reduce((sum: number, q: any) => sum + (q as number), 0) as number;

  return (
    <div className="space-y-6 text-sm">
      {/* Sub tabs */}
      <div className="flex border-b border-gray-100 bg-white p-2 text-xs rounded-xl shadow-xs border flex-wrap">
        <button
          onClick={() => { setActiveTab('create'); setSuccess(null); }}
          className={`flex items-center gap-1.5 px-4 py-2 font-bold rounded-lg cursor-pointer transition-all ${
            activeTab === 'create'
              ? 'bg-emerald-600 text-white shadow-xs'
              : 'text-gray-600 hover:bg-gray-50'
          }`}
        >
          <ShoppingCart className="w-4 h-4" /> Order Supply Items
        </button>
        <button
          onClick={() => { setActiveTab('history'); setSuccess(null); }}
          className={`flex items-center gap-1.5 px-4 py-2 font-bold rounded-lg cursor-pointer transition-all ml-1 ${
            activeTab === 'history'
              ? 'bg-emerald-600 text-white shadow-xs'
              : 'text-gray-600 hover:bg-gray-50'
          }`}
        >
          <ClipboardList className="w-4 h-4" /> My Requisitions History
          {requisitions.length > 0 && (
            <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-bold font-mono ml-1 ${
              activeTab === 'history' ? 'bg-emerald-500 text-white' : 'bg-emerald-100 text-emerald-800'
            }`}>
              {requisitions.length}
            </span>
          )}
        </button>
      </div>

      {success && <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-700 rounded-lg font-medium">{success}</div>}
      {error && <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-lg font-medium">{error}</div>}

      {/* -----------------------------------------------------------
          TAB: ORDER STATIONERY
         ----------------------------------------------------------- */}
      {activeTab === 'create' && (
        <div className="grid grid-cols-1 xl:grid-cols-4 gap-6 items-start">
          
          {/* Catalog panel */}
          <div className="xl:col-span-3 space-y-4">
            {/* Catalog header with search */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 bg-white p-4 rounded-xl border border-gray-200 shadow-xs">
              <div className="relative md:col-span-2">
                <Search className="absolute left-3 top-2.5 w-4 h-4 text-emerald-600" />
                <input
                  type="text"
                  placeholder="Type to search item name, code, or details..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full pl-9 pr-4 py-1.5 border border-gray-250 rounded-lg text-xs focus:ring-1 focus:ring-emerald-600 focus:outline-hidden bg-slate-50/40"
                />
              </div>

              <div className="relative">
                <Filter className="absolute left-3 top-2.5 w-4 h-4 text-gray-400" />
                <select
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  className="w-full pl-9 pr-3 py-1.5 border border-gray-250 rounded-lg text-xs bg-white cursor-pointer appearance-none focus:ring-1 focus:ring-emerald-600 focus:outline-hidden"
                >
                  <option value="All">All Categories</option>
                  {categories.map(cat => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* Catalog Items - Sizable Row List Layout (Non-Box) */}
            <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 border-b border-gray-200 text-gray-500 uppercase tracking-widest text-[10px] font-mono font-bold">
                      <th className="px-5 py-3">Item Code</th>
                      <th className="px-5 py-3">Resource / Description</th>
                      <th className="px-5 py-3">Category</th>
                      <th className="px-5 py-3 text-center">Stock Level</th>
                      <th className="px-5 py-3 text-center">Unit Type</th>
                      <th className="px-5 py-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-150">
                    {filteredCatalog.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="px-5 py-12 text-center text-gray-400 italic">
                          No requisition items matching catalog selection or search keywords.
                        </td>
                      </tr>
                    ) : (
                      filteredCatalog.map((item) => {
                        const alreadySelected = cart[item.code] || 0;
                        const isOutOfStock = item.currentStock === 0;
                        const isNearLow = item.currentStock < item.minStock;

                        return (
                          <tr 
                            key={item.code} 
                            className={`hover:bg-slate-50/50 transition-colors ${
                              alreadySelected > 0 ? 'bg-emerald-50/20' : ''
                            }`}
                          >
                            <td className="px-5 py-3.5 whitespace-nowrap">
                              <span className="font-mono text-[10px] font-bold text-gray-500 bg-slate-100/80 px-2 py-0.5 rounded border border-gray-200">
                                {item.code}
                              </span>
                            </td>
                            
                            <td className="px-5 py-3.5">
                              <div>
                                <div className="font-bold text-gray-800 text-xs">{item.name}</div>
                                {item.description && (
                                  <p className="text-[10px] text-gray-400 mt-0.5 max-w-sm font-sans italic line-clamp-1">
                                    “{item.description}”
                                  </p>
                                )}
                              </div>
                            </td>

                            <td className="px-5 py-3.5 whitespace-nowrap text-gray-500 text-[11px]">
                              {item.category}
                            </td>

                            <td className="px-5 py-3.5 whitespace-nowrap text-center">
                              <div className="flex flex-col items-center">
                                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                                  isOutOfStock 
                                    ? 'bg-rose-50 text-rose-700 border border-rose-100' 
                                    : isNearLow 
                                    ? 'bg-amber-50 text-amber-850 border border-amber-100' 
                                    : 'bg-emerald-50 text-emerald-800 border border-emerald-100'
                                }`}>
                                  {isOutOfStock ? 'No Stock' : isNearLow ? 'Low Stock' : 'Available'}
                                </span>
                                <span className="text-[9px] text-gray-400 font-mono mt-0.5">{item.currentStock} in store</span>
                              </div>
                            </td>

                            <td className="px-5 py-3.5 whitespace-nowrap text-center text-gray-650 font-medium">
                              {item.unit}
                            </td>

                            <td className="px-5 py-3.5 whitespace-nowrap text-right">
                              <button
                                onClick={() => addToCart(item.code)}
                                disabled={isOutOfStock}
                                className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-all inline-flex items-center gap-1 ${
                                  isOutOfStock
                                    ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                                    : 'bg-[#004851] hover:bg-[#00363d] text-white shadow-xs hover:shadow-sm'
                                }`}
                              >
                                <Plus className="w-3.5 h-3.5" /> 
                                {alreadySelected > 0 ? `Order (${alreadySelected})` : 'Order'}
                              </button>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Cart sidebar */}
          <div className="xl:col-span-1 bg-white p-4 rounded-xl border border-gray-100 shadow-sm space-y-4">
            <div className="flex items-center justify-between border-b border-gray-50 pb-3">
              <h3 className="font-bold text-gray-800 flex items-center gap-1.5">
                <ShoppingCart className="w-4 h-4 text-emerald-600" />
                Current Order Draft
              </h3>
              {(cartItemsCount as number) > 0 && (
                <button 
                  onClick={clearCart} 
                  className="text-[10px] text-rose-500 hover:text-rose-700 font-bold cursor-pointer uppercase tracking-wider"
                >
                  Clear
                </button>
              )}
            </div>

            {Object.keys(cart).length === 0 ? (
              <div className="py-12 text-center text-gray-400 space-y-2">
                <ShoppingCart className="w-10 h-10 text-gray-200 mx-auto stroke-[1.5]" />
                <p className="font-semibold text-gray-500 text-xs">Your order draft is empty</p>
                <p className="text-[10px] text-gray-400">Click "+ Order" on resource cards to assemble lines.</p>
              </div>
            ) : (
              <form onSubmit={handleCartSubmit} className="space-y-4">
                {/* Cart list items */}
                <div className="space-y-3 max-h-72 overflow-y-auto pr-1 divide-y divide-gray-50">
                  {Object.entries(cart).map(([itemCode, qtyVal]) => {
                    const qty = qtyVal as number;
                    const item = inventory.find(i => i.code === itemCode);
                    if (!item) return null;
                    return (
                      <div key={itemCode} className="pt-2 flex items-start justify-between gap-1">
                        <div className="min-w-0 flex-1">
                          <h4 className="font-semibold text-gray-800 text-xs truncate">{item.name}</h4>
                          <span className="text-[10px] text-gray-400 font-mono block mt-0.5">Code: {itemCode}</span>
                        </div>
                        <div className="flex flex-col items-end gap-1.5 shrink-0">
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => updateCartQty(itemCode, qty - 1)}
                              className="h-5 w-5 border border-gray-200 hover:bg-gray-100 rounded flex items-center justify-center font-bold font-mono text-gray-600 cursor-pointer text-xs"
                            >
                              -
                            </button>
                            <span className="w-6 text-center font-bold font-mono text-xs">{qty}</span>
                            <button
                              type="button"
                              onClick={() => updateCartQty(itemCode, qty + 1)}
                              className="h-5 w-5 border border-gray-200 hover:bg-gray-100 rounded flex items-center justify-center font-bold font-mono text-gray-600 cursor-pointer text-xs"
                            >
                              +
                            </button>
                            <button
                              type="button"
                              onClick={() => removeFromCart(itemCode)}
                              className="text-gray-400 hover:text-rose-500 h-5 w-5 flex items-center justify-center ml-1 border hover:border-rose-100 rounded bg-transparent"
                              title="Delete line"
                            >
                              <Trash2 className="w-3" />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Remarks */}
                <div className="space-y-1 pt-2 border-t border-gray-50">
                  <label className="block text-[10px] font-semibold text-gray-600">Requisition Reason / Comments</label>
                  <textarea
                    required
                    placeholder="Provide purpose (e.g., Marketing event flyers preparation, client presentation, replenishment)."
                    value={remarks}
                    onChange={(e) => setRemarks(e.target.value)}
                    className="w-full text-xs p-2 border border-gray-200 rounded-lg h-16 resize-none focus:outline-none focus:ring-1 focus:ring-emerald-500"
                  />
                </div>

                {/* Submission button */}
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full bg-[#004851] hover:bg-[#00363d] text-white font-bold p-2 text-xs rounded-lg shadow-xs hover:shadow transition-all inline-flex items-center justify-center gap-1.5 disabled:opacity-55 cursor-pointer"
                >
                  {submitting ? "Sending requisition..." : `Submit Requisition (${cartItemsCount} items)`}
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* -----------------------------------------------------------
          TAB: HISTORY & Deep line statuses
         ----------------------------------------------------------- */}
      {activeTab === 'history' && (
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
          <div className="p-4 border-b border-gray-50">
            <h3 className="font-bold text-gray-800 flex items-center gap-1.5">
              <ClipboardList className="w-4 h-4 text-emerald-600 animate-pulse" />
              Tracking Filed Requisitions
            </h3>
            <p className="text-[10px] text-gray-400 mt-0.5">Click any requisition track ledger item to reveal line-by-line manager reviews and remarks.</p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-100 font-semibold text-gray-500 uppercase tracking-wider text-[10px]/[1.5]">
                  <th className="px-6 py-3 font-mono">Req ID</th>
                  <th className="px-6 py-3">Date Submitted</th>
                  <th className="px-6 py-3">Resources Requested</th>
                  <th className="px-6 py-3">Global Comments</th>
                  <th className="px-6 py-3 text-center">Requisition Status</th>
                  <th className="px-6 py-3 text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {requisitions.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-6 py-10 text-center text-gray-400">
                      You haven't filed any requisition requests yet. Let's create one.
                    </td>
                  </tr>
                ) : (
                  requisitions.map((req) => {
                    const totalItems = req.items.length;
                    const itemsPreview = req.items.map(it => `${it.itemName} (${it.requestedQty})`).join(', ');

                    let statusClass = "bg-amber-100 text-amber-800";
                    if (req.status === 'issued') statusClass = "bg-green-100 text-green-800";
                    if (req.status === 'partially_approved') statusClass = "bg-indigo-100 text-indigo-800";
                    if (req.status === 'rejected') statusClass = "bg-rose-100 text-rose-800";

                    return (
                      <tr key={req.id} className="hover:bg-gray-50/50 transition-colors">
                        <td className="px-6 py-4 font-mono font-bold text-gray-700 text-xs">{req.id}</td>
                        <td className="px-6 py-4 font-mono text-gray-500 text-xs">
                          {new Date(req.date).toLocaleString()}
                        </td>
                        <td className="px-6 py-4 max-w-sm">
                          <div className="truncate font-semibold text-gray-700">{itemsPreview}</div>
                          <span className="text-[10px] text-gray-400 block mt-0.5">{totalItems} unique lines</span>
                        </td>
                        <td className="px-6 py-4 max-w-xs text-gray-500 italic truncate font-sans">
                          {req.remarks ? req.remarks : '—'}
                        </td>
                        <td className="px-6 py-4 text-center">
                          <span className={`inline-flex px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${statusClass}`}>
                            {req.status.replace('_', ' ')}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-right">
                          <button
                            onClick={() => setViewingDetailReq(req)}
                            className="text-emerald-600 hover:text-emerald-700 font-bold inline-flex items-center gap-0.5 cursor-pointer"
                          >
                            Track & Verify <ChevronRight className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* -----------------------------------------------------------
          MODAL: DEEP TRACK STATUS REPORT
         ----------------------------------------------------------- */}
      {viewingDetailReq && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4 z-50 print:bg-white print:p-0 print:block">
          <div id="section-to-print" className="bg-white rounded-xl shadow-2xl border border-gray-100 max-w-2xl w-full max-h-[90vh] overflow-y-auto animate-in scale-in duration-200 print:shadow-none print:border-none print:w-full print:max-h-none print:h-auto">
            {/* Header */}
            <div className="flex items-center justify-between p-4 border-b border-gray-100 bg-slate-50/50">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="font-bold text-gray-800 text-base">Requisition Line Status Reports</h3>
                  <span className="font-mono font-bold bg-slate-200/80 text-gray-700 px-2 py-0.5 rounded text-xs">{viewingDetailReq.id}</span>
                </div>
                <p className="text-xs text-gray-400 mt-1 font-mono">
                  Filed on {new Date(viewingDetailReq.date).toLocaleDateString()} {new Date(viewingDetailReq.date).toLocaleTimeString()}
                </p>
              </div>
              <button 
                onClick={() => setViewingDetailReq(null)} 
                className="text-gray-400 hover:text-gray-600 p-1 text-sm font-semibold cursor-pointer"
              >
                ✕
              </button>
            </div>

            {/* Content list */}
            <div className="p-4 space-y-4 text-xs">
              
              {/* Approval status header info */}
              <div className="grid grid-cols-2 gap-4 bg-slate-50 border border-slate-100 p-3 rounded-xl justify-between">
                <div>
                  <span className="text-[10px] text-gray-400 font-mono block">Overall Requisition Status</span>
                  <span className={`inline-flex px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider block mt-1 ${
                    viewingDetailReq.status === 'issued' 
                      ? 'bg-green-100 text-green-800' 
                      : viewingDetailReq.status === 'partially_approved'
                      ? 'bg-indigo-100 text-indigo-850'
                      : viewingDetailReq.status === 'rejected'
                      ? 'bg-rose-100 text-rose-800'
                      : 'bg-amber-100 text-amber-800'
                  }`}>
                    {viewingDetailReq.status.replace('_', ' ')}
                  </span>
                </div>
                {viewingDetailReq.approvalDate && (
                  <div className="text-right">
                    <span className="text-[10px] text-gray-400 font-mono block">Evaluated On Date</span>
                    <strong className="text-gray-700 font-sans block mt-1 text-xs">
                      {new Date(viewingDetailReq.approvalDate).toLocaleDateString()}
                    </strong>
                    <span className="text-[10px] text-gray-400 font-mono mt-0.5 block">By: {viewingDetailReq.approvedBy || 'Manager'}</span>
                  </div>
                )}
              </div>

              {/* Items breakdown list */}
              <div className="space-y-2">
                <h4 className="font-bold text-gray-400 uppercase tracking-wider text-[10px]">Line Item Decisions</h4>
                
                <div className="border border-gray-100 rounded-xl overflow-hidden divide-y divide-gray-50 shadow-xs bg-white">
                  {viewingDetailReq.items.map((line, idx) => {
                    let lineStatusClass = "bg-amber-50 text-amber-800 border-amber-100";
                    let lineIcon = Clock;
                    
                    if (line.status === 'approved') {
                      lineStatusClass = "bg-emerald-50 text-emerald-800 border-emerald-100";
                      lineIcon = CheckCircle;
                    } else if (line.status === 'rejected') {
                      lineStatusClass = "bg-rose-50 text-rose-800 border-rose-100";
                      lineIcon = XCircle;
                    }

                    const LineIcon = lineIcon;

                    return (
                      <div key={idx} className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs">
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <span className="font-mono font-bold text-slate-400 text-[10px] bg-slate-50 border px-1.5 rounded h-4 flex items-center">{line.itemCode}</span>
                            <h5 className="font-bold text-gray-800 truncate mb-0.5">{line.itemName}</h5>
                          </div>
                          <span className="text-[10px] text-gray-450 block mt-1 font-mono">{line.category} · {line.unit}</span>
                          
                          {line.remarks && (
                            <p className="mt-2 text-[11px] bg-gray-50 border border-gray-100 rounded p-1.5 text-gray-500 italic block">
                              ✍🏻 Line Remark: {line.remarks}
                            </p>
                          )}
                        </div>

                        {/* Totals & decisions panel */}
                        <div className="flex items-center gap-4 shrink-0 justify-between md:justify-end border-t md:border-transparent pt-3 md:pt-0">
                          <div className="text-center font-mono">
                            <span className="text-[9px] text-gray-400 uppercase tracking-wider block font-sans">Requested</span>
                            <span className="text-gray-600 font-bold text-sm block">{line.requestedQty}</span>
                          </div>
                          <div className="text-center h-4 flex items-center text-gray-300">→</div>
                          <div className="text-center font-mono">
                            <span className="text-[9px] text-gray-400 uppercase tracking-wider block font-sans">Allocated</span>
                            <span className={`font-bold text-sm block ${line.status === 'approved' ? 'text-emerald-600' : 'text-gray-400'}`}>
                              {line.approvedQty}
                            </span>
                          </div>
                          <div className="text-right">
                            <span className={`inline-flex items-center gap-1 border px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${lineStatusClass}`}>
                              <LineIcon className="w-3 h-3" />
                              {line.status}
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Overall Approver comments */}
              {viewingDetailReq.remarks && (
                <div className="space-y-1.5 pt-2">
                  <span className="block text-[10px] font-bold text-gray-450 uppercase tracking-wider">Admin Final Remarks</span>
                  <div className="bg-slate-50 border border-slate-150 p-3 rounded-xl italic text-gray-600 text-xs">
                    “ {viewingDetailReq.remarks} ”
                  </div>
                </div>
              )}
            </div>

            {/* Close button */}
            <div className="p-4 border-t border-gray-100 flex justify-between items-center bg-slate-50/50 print:hidden">
              <button
                type="button"
                onClick={() => {
                  if (isIframe) {
                    setShowPrintModal(true);
                  } else {
                    window.focus();
                    window.print();
                  }
                }}
                className="px-4 py-1.5 border border-[#f37021]/30 bg-[#f37021]/5 hover:bg-[#f37021]/15 text-[#f37021] font-bold rounded-lg cursor-pointer transition-colors flex items-center gap-1.5 text-xs"
              >
                <Printer className="w-3.5 h-3.5" /> Print / PDF Slip
              </button>
              <button
                type="button"
                onClick={() => setViewingDetailReq(null)}
                className="px-5 py-1.5 bg-gray-800 hover:bg-gray-950 text-white rounded-lg font-medium cursor-pointer text-xs"
              >
                Close Report
              </button>
            </div>
          </div>
        </div>
      )}

      {showPrintModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 z-[9999] animate-fade-in text-xs font-sans">
          <div className="bg-white rounded-xl border border-gray-200 shadow-2xl max-w-sm w-full overflow-hidden">
            <div className="px-4 py-3 bg-[#004851] text-white flex justify-between items-center">
              <span className="font-bold flex items-center gap-1.5 uppercase tracking-wider text-[11px] font-mono">
                🔒 Security Notice
              </span>
              <button 
                type="button"
                onClick={() => { setShowPrintModal(false); setCopied(false); }}
                className="text-white hover:text-gray-200 font-semibold cursor-pointer"
              >
                ✕
              </button>
            </div>
            <div className="p-5 space-y-4 text-left">
              <div className="p-3 bg-amber-50 border border-amber-200 text-amber-950 rounded-lg flex gap-2">
                <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <h4 className="font-bold text-xs">Print Blocked by Browser</h4>
                  <p className="text-[11px] leading-relaxed mt-0.5 text-amber-900 font-sans">
                    Your web browser blocks initiating a system print dialog directly inside sandboxed preview windows.
                  </p>
                </div>
              </div>
              
              <p className="text-gray-600 leading-relaxed text-[11px] font-sans">
                To securely print or download this report as a PDF, please open this application in a new browser tab.
              </p>

              <div className="flex flex-col gap-2 pt-1 font-sans text-[10px]">
                <a 
                  href={window.location.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full bg-[#f37021] hover:bg-[#d95c14] text-white font-bold py-2 px-3 text-center rounded-lg transition-colors cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <ExternalLink className="w-3.5 h-3.5" /> Open App in New Tab
                </a>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText(window.location.href);
                    setCopied(true);
                  }}
                  className="w-full border border-gray-200 hover:bg-gray-50 text-gray-700 py-1.5 px-3 rounded-lg transition-colors cursor-pointer flex items-center justify-center gap-1.5"
                >
                  {copied ? "✓ Address Copied!" : "📋 Copy Web Address"}
                </button>
              </div>
            </div>
            <div className="px-4 py-3 bg-slate-50 border-t border-gray-100 flex justify-end">
              <button
                type="button"
                onClick={() => { setShowPrintModal(false); setCopied(false); }}
                className="px-4 py-1.5 bg-gray-200 hover:bg-gray-300 text-gray-700 font-bold rounded-lg cursor-pointer text-[10px] uppercase tracking-wider transition-colors"
              >
                Close Notice
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
