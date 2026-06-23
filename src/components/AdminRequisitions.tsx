import React, { useState } from 'react';
import { 
  FileText, Check, X, ClipboardList, Clock, AlertCircle, ShoppingCart, 
  MapPin, CheckCircle2, AlertTriangle, ArrowUpDown, CornerDownRight, User2, MessageSquare, Search, Printer, ExternalLink
} from 'lucide-react';
import { Requisition, InventoryItem } from '../types';

interface AdminRequisitionsProps {
  requisitions: Requisition[];
  inventory: InventoryItem[];
  onProcessRequisition: (
    reqId: string, 
    payload: { itemDecisions: any[]; remarks: string }
  ) => Promise<void>;
  error: string | null;
  success: string | null;
}

export default function AdminRequisitions({
  requisitions,
  inventory,
  onProcessRequisition,
  error,
  success
}: AdminRequisitionsProps) {
  const [selectedReq, setSelectedReq] = useState<Requisition | null>(null);
  const [statusFilter, setStatusFilter] = useState('all'); // all, pending, issued, partially_approved, rejected
  const [remarks, setRemarks] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  
  // Line-item configurations while evaluating a requisition
  // Map of itemCode -> { approvedQty: number, status: 'approved' | 'rejected', remarks: string }
  const [decisions, setDecisions] = useState<Record<string, { approvedQty: number; status: 'approved' | 'rejected'; remarks: string }>>({});
  const [processing, setProcessing] = useState(false);
  const [modalErrorMessage, setModalErrorMessage] = useState<string | null>(null);

  // Print support in sandboxed iframe environments
  const [showPrintModal, setShowPrintModal] = useState(false);
  const [copied, setCopied] = useState(false);
  const isIframe = typeof window !== 'undefined' && window.self !== window.top;

  const startEvaluation = (req: Requisition) => {
    setSelectedReq(req);
    setRemarks(req.remarks || '');
    setModalErrorMessage(null);
    
    // Seed initial decisions: default approvedQty = requestedQty, status = 'approved'
    const initialDecisions: typeof decisions = {};
    for (const item of req.items) {
      initialDecisions[item.itemCode] = {
        approvedQty: item.requestedQty,
        status: 'approved',
        remarks: item.remarks || ''
      };
    }
    setDecisions(initialDecisions);
  };

  const handleQtyChange = (itemCode: string, value: number) => {
    const safeVal = Math.max(0, value);
    setDecisions(prev => ({
      ...prev,
      [itemCode]: {
        ...prev[itemCode],
        approvedQty: safeVal,
        // If qty is set to 0, automatically flag as rejected
        status: safeVal === 0 ? 'rejected' : 'approved'
      }
    }));
  };

  const handleStatusChange = (itemCode: string, status: 'approved' | 'rejected') => {
    setDecisions(prev => {
      const current = prev[itemCode];
      return {
        ...prev,
        [itemCode]: {
          ...current,
          status,
          approvedQty: status === 'rejected' ? 0 : (current.approvedQty === 0 ? 1 : current.approvedQty)
        }
      };
    });
  };

  const handleLineRemarksChange = (itemCode: string, lineRemarks: string) => {
    setDecisions(prev => ({
      ...prev,
      [itemCode]: {
        ...prev[itemCode],
        remarks: lineRemarks
      }
    }));
  };

  const handleSubmitEvaluation = async () => {
    if (!selectedReq) return;
    setProcessing(true);
    setModalErrorMessage(null);

    // Format payload
    const itemDecisions = Object.entries(decisions).map(([itemCode, dec]) => {
      const d = dec as { approvedQty: number; status: string; remarks: string };
      return {
        itemCode,
        approvedQty: d.approvedQty,
        status: d.status,
        remarks: d.remarks
      };
    });

    try {
      await onProcessRequisition(selectedReq.id, {
        itemDecisions,
        remarks: remarks.trim()
      });
      setSelectedReq(null); // Close board
    } catch (err: any) {
      setModalErrorMessage(err.message || 'Approval dispatch failed.');
    } finally {
      setProcessing(false);
    }
  };

  const filteredReqs = requisitions.filter(r => {
    const matchesStatus = statusFilter === 'all' || r.status === statusFilter;
    const matchesSearch = 
      r.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
      r.userName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      r.userId.toLowerCase().includes(searchTerm.toLowerCase()) ||
      r.userDepartment.toLowerCase().includes(searchTerm.toLowerCase()) ||
      r.items.some(it => 
        it.itemName.toLowerCase().includes(searchTerm.toLowerCase()) || 
        it.itemCode.toLowerCase().includes(searchTerm.toLowerCase())
      );
    return matchesStatus && matchesSearch;
  });

  return (
    <div className="space-y-6">
      {/* Search and control room bar */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 bg-white p-4 rounded-xl border border-gray-200 shadow-xs">
        <div className="relative md:col-span-2">
          <Search className="absolute left-3 top-2.5 w-4 h-4 text-emerald-600" />
          <input
            type="text"
            placeholder="Search by name, ID, department, req ID, code or Stationery item details..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-4 py-1.5 border border-gray-250 rounded-lg text-xs focus:ring-1 focus:ring-emerald-600 focus:outline-hidden bg-slate-50/40"
          />
        </div>

        <div className="flex items-center gap-1.5 justify-end text-xs text-gray-650">
          <span className="font-semibold text-gray-500 font-mono text-[10px] uppercase tracking-wider shrink-0">Filter by Status:</span>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-full md:w-auto px-3 py-1.5 border border-gray-250 rounded-lg text-xs bg-white font-medium cursor-pointer focus:ring-1 focus:ring-emerald-600 focus:outline-hidden"
          >
            <option value="all">All Statuses</option>
            <option value="pending">Pending Review</option>
            <option value="issued">Fully Issued</option>
            <option value="partially_approved">Partially Approved</option>
            <option value="rejected">Rejected</option>
          </select>
        </div>
      </div>

      {error && <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-lg text-sm font-medium">{error}</div>}
      {success && <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-700 rounded-lg text-sm font-medium">{success}</div>}

      {/* Requests Row-style Table Listing */}
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-gray-200 text-gray-500 uppercase tracking-widest text-[10px] font-mono font-bold">
                <th className="px-5 py-3">Req ID / Date</th>
                <th className="px-5 py-3">Employee Details</th>
                <th className="px-5 py-3">Department</th>
                <th className="px-5 py-3">Requested Supplies</th>
                <th className="px-5 py-3 text-center">Volume (Req → Approved)</th>
                <th className="px-5 py-3 text-center">Status</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-150">
              {filteredReqs.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-5 py-12 text-center text-gray-450 italic">
                    <FileText className="w-10 h-10 text-gray-300 mx-auto mb-2 stroke-[1.5]" />
                    <div className="font-semibold text-gray-700 not-italic text-xs">No requisitions found</div>
                    <p className="text-[11px] text-gray-400 mt-0.5">No requisitions currently match your search query or filter credentials.</p>
                  </td>
                </tr>
              ) : (
                filteredReqs.map((req) => {
                  const isPending = req.status === 'pending';
                  const totalRequested = req.items.reduce((sum, i) => sum + i.requestedQty, 0);
                  const totalApproved = req.items.reduce((sum, i) => sum + i.approvedQty, 0);

                  let statusBadge = "bg-amber-50 text-amber-850 border border-amber-100";
                  if (req.status === 'issued') statusBadge = "bg-emerald-50 text-emerald-800 border border-emerald-100";
                  if (req.status === 'partially_approved') statusBadge = "bg-indigo-50 text-indigo-800 border border-indigo-100";
                  if (req.status === 'rejected') statusBadge = "bg-rose-50 text-rose-800 border border-rose-100";

                  return (
                    <tr 
                      key={req.id} 
                      className={`hover:bg-slate-50/50 transition-colors ${
                        isPending ? 'bg-amber-50/5' : ''
                      }`}
                    >
                      {/* ID / Date */}
                      <td className="px-5 py-3.5 whitespace-nowrap">
                        <div className="font-mono font-bold text-gray-900 text-xs">{req.id}</div>
                        <div className="text-[10px] text-gray-400 mt-0.5 font-mono">
                          {new Date(req.date).toLocaleString()}
                        </div>
                      </td>

                      {/* Employee */}
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-2.5">
                          <div className="h-7 w-7 rounded-full bg-emerald-50 border border-emerald-100 text-emerald-700 flex items-center justify-center font-bold text-[10px] shrink-0">
                            {req.userName.split(' ').map(n=>n[0]).join('')}
                          </div>
                          <div>
                            <div className="font-bold text-gray-800 text-xs">{req.userName}</div>
                            <div className="text-[10px] text-gray-450 font-mono">ID: {req.userId}</div>
                          </div>
                        </div>
                      </td>

                      {/* Department */}
                      <td className="px-5 py-3.5 whitespace-nowrap">
                        <span className="inline-flex items-center bg-slate-100/80 text-gray-650 text-[10px] font-bold px-2 py-0.5 rounded-full border border-gray-200">
                          {req.userDepartment}
                        </span>
                      </td>

                      {/* Supplies Preview */}
                      <td className="px-5 py-3.5">
                        <div className="max-w-sm">
                          <div className="flex flex-wrap gap-1">
                            {req.items.map((it) => (
                              <span 
                                key={it.itemCode} 
                                className="inline-flex items-center gap-1 bg-gray-50 border border-gray-200 rounded px-1.5 py-0.5 text-[9px] font-mono text-gray-650"
                              >
                                <span className="font-bold text-gray-900">{it.requestedQty}x</span> 
                                <span className="max-w-[120px] truncate">{it.itemName}</span>
                              </span>
                            ))}
                          </div>
                          {req.remarks && (
                            <p className="text-[10px] text-gray-400 italic mt-1 line-clamp-1 max-w-xs font-sans">
                              “{req.remarks}”
                            </p>
                          )}
                        </div>
                      </td>

                      {/* Volume */}
                      <td className="px-5 py-3.5 text-center whitespace-nowrap font-mono">
                        <div className="text-gray-600">
                          <span>Requested: <strong className="font-bold">{totalRequested}</strong></span>
                        </div>
                        {!isPending && (
                          <div className="text-emerald-600 font-bold mt-0.5">
                            Approved: {totalApproved}
                          </div>
                        )}
                      </td>

                      {/* Status */}
                      <td className="px-5 py-3.5 text-center whitespace-nowrap">
                        <span className={`inline-flex px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${statusBadge}`}>
                          {req.status.replace('_', ' ')}
                        </span>
                      </td>

                      {/* Action */}
                      <td className="px-5 py-3.5 text-right whitespace-nowrap">
                        {isPending ? (
                          <button
                            onClick={() => startEvaluation(req)}
                            className="bg-[#004851] hover:bg-[#00363d] text-white font-bold text-xs px-3 py-1.5 rounded-lg shadow-xs hover:shadow-xs transition-all cursor-pointer inline-flex items-center gap-1"
                          >
                            Evaluate & Issue
                          </button>
                        ) : (
                          <button
                            onClick={() => alert(`This requisition is finalized. Status: ${req.status}. ${req.remarks ? 'Remarks: ' + req.remarks : ''}`)}
                            className="text-gray-500 hover:text-emerald-600 hover:bg-slate-100 text-[10px] font-bold px-2.5 py-1 rounded-md cursor-pointer transition-colors"
                          >
                            View Logs
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* -----------------------------------------------------------
          MODAL / EVALUATION BOARD (Highly customized for dynamic items inputs)
         ----------------------------------------------------------- */}
      {selectedReq && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4 z-50 print:bg-white print:p-0 print:block">
          <div id="section-to-print" className="bg-white rounded-xl shadow-2xl border border-gray-100 max-w-4xl w-full max-h-[92vh] flex flex-col overflow-hidden animate-in scale-in duration-200 print:shadow-none print:border-none print:w-full print:max-h-none print:h-auto">
            {/* Header */}
            <div className="flex items-center justify-between p-4 border-b border-gray-100 bg-slate-50/50">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="font-bold text-gray-800 text-base">Requisition Evaluation</h3>
                  <span className="font-mono font-bold bg-slate-200/80 text-gray-700 px-2.2 py-0.5 rounded text-xs">{selectedReq.id}</span>
                </div>
                <p className="text-xs text-gray-400 mt-1 font-mono">
                  Requested by: <strong className="text-gray-700 font-sans">{selectedReq.userName}</strong> ({selectedReq.userDepartment}) on {new Date(selectedReq.date).toLocaleDateString()}
                </p>
              </div>
              <button 
                onClick={() => setSelectedReq(null)} 
                className="text-gray-400 hover:text-gray-600 p-1 text-sm font-semibold cursor-pointer"
              >
                ✕
              </button>
            </div>

            {/* Main Evaluation Grid */}
            <div className="flex-1 p-4 overflow-y-auto space-y-4 text-xs">
              {modalErrorMessage && <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-lg font-medium">{modalErrorMessage}</div>}

              {/* Instructions Banner */}
              <div className="bg-amber-50/80 border border-amber-200 rounded-xl p-3 flex gap-2 text-amber-800 leading-relaxed">
                <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <h4 className="font-bold">Flexible Quota Allocation:</h4>
                  <p className="mt-0.5 leading-snug">
                    You can approve, adjust, or reject items line-by-line. Modified values trigger automatic stock ledger accounting and inform the requestor instantly.
                  </p>
                </div>
              </div>

              {/* Items Evaluation Table */}
              <div className="border border-gray-100 rounded-xl overflow-hidden shadow-xs bg-white">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-gray-50 border-b border-gray-100 font-semibold text-gray-500 uppercase tracking-wider text-[10px]">
                      <th className="px-4 py-3">Code / Item details</th>
                      <th className="px-4 py-3 text-center">In Stock</th>
                      <th className="px-4 py-3 text-center">Requested Qty</th>
                      <th className="px-4 py-3 text-center w-48">Approved Qty</th>
                      <th className="px-4 py-3 text-center">Action</th>
                      <th className="px-4 py-3">Remarks / Adjust Reason</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50">
                    {selectedReq.items.map((line) => {
                      const catalogItem = inventory.find(i => i.code === line.itemCode);
                      const currentStockLimit = catalogItem ? catalogItem.currentStock : 0;
                      const isStockCriticallyLow = currentStockLimit < line.requestedQty;
                      const decision = decisions[line.itemCode] || { approvedQty: line.requestedQty, status: 'approved', remarks: '' };

                      return (
                        <tr key={line.itemCode} className={`hover:bg-slate-50/30 transition-colors ${decision.status === 'rejected' ? 'bg-rose-50/10' : ''}`}>
                          {/* Details */}
                          <td className="px-4 py-3">
                            <div className="font-mono font-bold text-gray-800 text-[11px]">{line.itemCode}</div>
                            <div className="font-semibold text-gray-700 text-xs mt-0.5">{line.itemName}</div>
                            <div className="text-[10px] text-gray-400 font-mono">{line.unit}</div>
                          </td>

                          {/* Stock Limit */}
                          <td className="px-4 py-3 text-center">
                            <span className={`font-mono font-bold px-2 py-0.5 rounded text-xs ${
                              isStockCriticallyLow 
                                ? 'bg-rose-50 text-rose-800 font-bold border border-rose-100 animate-pulse' 
                                : 'bg-emerald-50 text-emerald-800 border-emerald-100'
                            }`}>
                              {currentStockLimit}
                            </span>
                          </td>

                          {/* Requested */}
                          <td className="px-4 py-3 text-center font-mono font-bold text-gray-700 text-sm">{line.requestedQty}</td>

                          {/* Approved Qty - Editable input with helpers */}
                          <td className="px-4 py-3 text-center">
                            <div className="flex items-center justify-center gap-1">
                              <button
                                type="button"
                                disabled={decision.status === 'rejected'}
                                onClick={() => handleQtyChange(line.itemCode, decision.approvedQty - 1)}
                                className="h-7 w-7 border border-gray-200 hover:bg-gray-100 rounded-md flex items-center justify-center font-bold text-slate-600 cursor-pointer disabled:opacity-40 disabled:pointer-events-none transition-colors"
                              >
                                -
                              </button>
                              <input
                                type="number"
                                min="0"
                                max={9999}
                                disabled={decision.status === 'rejected'}
                                value={decision.approvedQty}
                                onChange={(e) => handleQtyChange(line.itemCode, parseInt(e.target.value) || 0)}
                                className="w-16 h-7 text-center border border-gray-200 rounded-md font-bold font-mono text-xs focus:ring-1 focus:ring-emerald-500 focus:outline-none"
                              />
                              <button
                                type="button"
                                disabled={decision.status === 'rejected'}
                                onClick={() => handleQtyChange(line.itemCode, decision.approvedQty + 1)}
                                className="h-7 w-7 border border-gray-200 hover:bg-gray-100 rounded-md flex items-center justify-center font-bold text-slate-600 cursor-pointer disabled:opacity-40 disabled:pointer-events-none transition-colors"
                              >
                                +
                              </button>
                            </div>
                            {/* Short indicators */}
                            {decision.approvedQty > line.requestedQty && (
                              <span className="text-[10px] text-amber-600 block mt-1 font-semibold">📈 Increasing allocation</span>
                            )}
                            {decision.approvedQty < line.requestedQty && decision.approvedQty > 0 && (
                              <span className="text-[10px] text-indigo-500 block mt-1 font-semibold">📉 Decreasing allocation</span>
                            )}
                          </td>

                          {/* Action toggle */}
                          <td className="px-4 py-3 text-center">
                            <div className="inline-flex rounded-md border border-gray-200 p-0.5 overflow-hidden bg-white">
                              <button
                                type="button"
                                onClick={() => handleStatusChange(line.itemCode, 'approved')}
                                className={`px-2 py-1 text-[10px] font-bold rounded cursor-pointer transition-colors ${
                                  decision.status === 'approved' 
                                    ? 'bg-emerald-600 text-white' 
                                    : 'text-gray-500 hover:bg-gray-50'
                                }`}
                              >
                                Approve
                              </button>
                              <button
                                type="button"
                                onClick={() => handleStatusChange(line.itemCode, 'rejected')}
                                className={`px-2 py-1 text-[10px] font-bold rounded cursor-pointer transition-colors ${
                                  decision.status === 'rejected' 
                                    ? 'bg-rose-600 text-white' 
                                    : 'text-gray-500 hover:bg-gray-50'
                                }`}
                              >
                                Reject
                              </button>
                            </div>
                          </td>

                          {/* Line item remarks */}
                          <td className="px-4 py-3">
                            <input
                              type="text"
                              placeholder="E.g., Adjusted due to stock shortages."
                              value={decision.remarks}
                              onChange={(e) => handleLineRemarksChange(line.itemCode, e.target.value)}
                              className="w-full hover:border-gray-300 border border-transparent border-b-gray-200 focus:border-b-emerald-500 focus:outline-none p-1 placeholder-gray-400 transition-all text-xs"
                            />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Global general Remarks */}
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-gray-600">Overall Approver Decision Memo / Remarks</label>
                <textarea
                  placeholder="Specify general justifications, pickup timeline instructions, or notes for the department supervisor..."
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  className="w-full p-2.5 border border-gray-200 rounded-xl text-xs h-16 resize-none"
                />
              </div>
            </div>

            {/* Footer buttons */}
            <div className="p-4 border-t border-gray-100 flex items-center justify-between bg-slate-50/50 print:hidden">
              <span className="text-xs text-gray-500">
                Processed via: Authorized Inventory Admin
              </span>
              
              <div className="flex items-center gap-2">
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
                  className="px-4 py-2 border border-[#f37021]/30 bg-[#f37021]/5 hover:bg-[#f37021]/15 text-[#f37021] font-bold rounded-lg cursor-pointer transition-colors flex items-center gap-1.5 text-xs"
                >
                  <Printer className="w-3.5 h-3.5" /> Print / PDF Slip
                </button>
                <button
                  type="button"
                  disabled={processing}
                  onClick={() => setSelectedReq(null)}
                  className="px-4 py-2 border border-gray-200 hover:bg-gray-100 text-gray-600 rounded-lg font-medium cursor-pointer transition-colors disabled:opacity-55"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={processing}
                  onClick={handleSubmitEvaluation}
                  className="px-4 py-2 bg-[#004851] hover:bg-[#00363d] text-white rounded-lg font-medium shadow-sm cursor-pointer transition-colors flex items-center gap-1.5 disabled:opacity-55"
                >
                  {processing ? "Posting..." : "Commit Decisions & Dispatch"}
                </button>
              </div>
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
