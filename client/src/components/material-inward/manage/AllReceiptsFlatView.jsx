import React, { useState } from 'react';
import { 
  FileText, 
  MoreVertical, 
  Eye, 
  Edit2, 
  Download, 
  Printer, 
  History, 
  CheckCircle2, 
  Ban, 
  Clock, 
  Lock, 
  Building2,
  Calendar,
  AlertCircle
} from 'lucide-react';
import { safeFormatDate } from '../../../utils/dateUtils';
import { formatINR } from '../../../utils/gstCalculator';
import QuickPeekPopover from './QuickPeekPopover';

const AllReceiptsFlatView = ({
  receipts = [],
  loading = false,
  onViewDetails,
  onEditReceipt,
  onApproveReceipt,
  onCancelReceipt,
  onDownloadPdf,
  onPrintReceipt,
  onViewAudit
}) => {
  const [activeMenuId, setActiveMenuId] = useState(null);

  const toggleMenu = (e, receiptId) => {
    e.stopPropagation();
    setActiveMenuId(prev => (prev === receiptId ? null : receiptId));
  };

  if (loading) {
    return (
      <div className="bg-white rounded-xl border border-slate-200 p-8 text-center space-y-3">
        <div className="w-8 h-8 rounded-full border-2 border-brand-denim border-t-transparent animate-spin mx-auto" />
        <p className="text-xs text-slate-500 font-medium">Loading flat receipts register...</p>
      </div>
    );
  }

  if (!receipts || receipts.length === 0) {
    return (
      <div className="bg-white rounded-xl border border-slate-200 p-10 text-center space-y-3">
        <div className="w-12 h-12 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
          <FileText size={24} />
        </div>
        <h4 className="text-sm font-bold text-slate-800">No Material Inward Receipts Found</h4>
        <p className="text-xs text-slate-500 max-w-sm mx-auto">
          No receipts match your search or filter criteria. Try adjusting your filters.
        </p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs border-collapse">
          <thead>
            <tr className="bg-slate-50/80 border-b border-slate-200 text-[10px] font-bold text-slate-500 uppercase tracking-wider">
              <th className="py-3 px-3 text-center w-12">Sr.</th>
              <th className="py-3 px-3">MIR Number</th>
              <th className="py-3 px-3">Ref Gate Pass</th>
              <th className="py-3 px-3">Vendor / Party</th>
              <th className="py-3 px-3">Inward Date</th>
              <th className="py-3 px-3">Gate Entry No.</th>
              <th className="py-3 px-3">Challan / Inv</th>
              <th className="py-3 px-3 text-center">Items</th>
              <th className="py-3 px-3 text-center text-brand-navy">Received Qty</th>
              <th className="py-3 px-3 text-right">Taxable (₹)</th>
              <th className="py-3 px-3 text-right">Total Tax (₹)</th>
              <th className="py-3 px-3 text-right font-extrabold text-slate-800">Grand Total (₹)</th>
              <th className="py-3 px-3 text-center">Status</th>
              <th className="py-3 px-3">Created By</th>
              <th className="py-3 px-3 text-center w-12">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {receipts.map((r, idx) => {
              const isApproved = String(r.status || '').toUpperCase() === 'APPROVED' || r.isApproved;
              const isCancelled = String(r.status || '').toUpperCase() === 'CANCELLED';
              const itemsCount = r.itemsCount || (r.items?.length || 0);

              const rawItems = Array.isArray(r.items) ? r.items : [];
              const computedQty = rawItems.reduce((s, it) => s + Number(it.receivedQuantity ?? it.receiveQty ?? 0), 0);
              const computedTaxable = rawItems.reduce((s, it) => {
                const q = Number(it.receivedQuantity ?? it.receiveQty ?? 0);
                const rate = Number(it.rate || 0);
                return s + (Number(it.taxableAmount) || (q * rate));
              }, 0);
              const computedTax = rawItems.reduce((s, it) => {
                const q = Number(it.receivedQuantity ?? it.receiveQty ?? 0);
                const rate = Number(it.rate || 0);
                const tax = Number(it.taxableAmount) || (q * rate);
                const gstPct = Number(it.gstPercentage ?? 18);
                return s + (Number(it.gstAmount) || (tax * gstPct / 100));
              }, 0);
              const computedGrand = computedTaxable + computedTax;

              const displayQty = (r.totalQuantity !== undefined && r.totalQuantity !== null && Number(r.totalQuantity) > 0)
                ? Number(r.totalQuantity)
                : computedQty;
              const displaySubtotal = (r.subtotal !== undefined && r.subtotal !== null && Number(r.subtotal) > 0)
                ? Number(r.subtotal)
                : computedTaxable;
              const displayTax = (r.taxAmount !== undefined && r.taxAmount !== null && Number(r.taxAmount) > 0)
                ? Number(r.taxAmount)
                : computedTax;
              const displayGrand = (r.grandTotal !== undefined && r.grandTotal !== null && Number(r.grandTotal) > 0)
                ? Number(r.grandTotal)
                : computedGrand;

              return (
                <tr
                  key={r._id || idx}
                  className={`hover:bg-slate-50/80 transition-colors ${
                    isCancelled ? 'bg-rose-50/30 opacity-70 hover:opacity-100' : ''
                  }`}
                >
                  {/* Sr No */}
                  <td className="py-3 px-3 text-center text-slate-400 font-semibold">
                    {idx + 1}
                  </td>

                  {/* MIR Number with Quick-Peek Popover */}
                  <td className="py-3 px-3">
                    <QuickPeekPopover receipt={r}>
                      <span 
                        onClick={() => onViewDetails(r)}
                        className="font-extrabold text-brand-navy hover:text-brand-denim hover:underline cursor-pointer flex items-center gap-1"
                      >
                        {r.inwardNumber}
                      </span>
                    </QuickPeekPopover>
                  </td>

                  {/* Parent Gate Pass Ref Badge */}
                  <td className="py-3 px-3">
                    <span className="inline-flex items-center gap-1 font-bold text-brand-denim bg-brand-denim/10 px-2 py-0.5 rounded text-[11px] border border-brand-denim/20">
                      {r.parentGatePass?.gatePassNumber || r.gatePassNumber || '-'}
                    </span>
                  </td>

                  {/* Vendor / Party Name */}
                  <td className="py-3 px-3 font-semibold text-slate-800 truncate max-w-[150px]">
                    {r.vendorName || r.partyName || r.parentGatePass?.partyName || '-'}
                  </td>

                  {/* Inward Date */}
                  <td className="py-3 px-3 text-slate-600 whitespace-nowrap">
                    {safeFormatDate(r.inwardDate || r.createdAt, 'dd MMM yyyy')}
                  </td>

                  {/* Gate Entry No */}
                  <td className="py-3 px-3 text-slate-700 font-medium">
                    {r.gateEntryNumber || '-'}
                  </td>

                  {/* Challan / Invoice No */}
                  <td className="py-3 px-3 text-slate-700 font-medium truncate max-w-[130px]">
                    {r.challanInvoiceNumber || '-'}
                  </td>

                  {/* Items Count */}
                  <td className="py-3 px-3 text-center font-bold text-slate-700">
                    {itemsCount}
                  </td>

                  {/* Received Qty */}
                  <td className="py-3 px-3 text-center font-extrabold text-brand-navy">
                    {displayQty}
                  </td>

                  {/* Taxable Value */}
                  <td className="py-3 px-3 text-right font-medium text-slate-600">
                    {formatINR(displaySubtotal)}
                  </td>

                  {/* Total Tax Amount */}
                  <td className="py-3 px-3 text-right font-medium text-slate-600">
                    {formatINR(displayTax)}
                  </td>

                  {/* Grand Total */}
                  <td className="py-3 px-3 text-right font-black text-brand-navy">
                    {formatINR(displayGrand)}
                  </td>

                  {/* Status Badge */}
                  <td className="py-3 px-3 text-center">
                    {isApproved ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-100 text-emerald-800 border border-emerald-300">
                        <CheckCircle2 size={11} className="text-emerald-600" /> Approved
                      </span>
                    ) : isCancelled ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-rose-100 text-rose-800 border border-rose-300">
                        <AlertCircle size={11} className="text-rose-600" /> Cancelled
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-300">
                        <Clock size={11} className="text-amber-600" /> Pending
                      </span>
                    )}
                  </td>

                  {/* Created By & Time */}
                  <td className="py-3 px-3 text-slate-600 truncate max-w-[120px]">
                    <span className="font-semibold block truncate">{r.createdBy || 'Store Exec'}</span>
                    <span className="text-[10px] text-slate-400 block truncate">
                      {safeFormatDate(r.createdAt || r.inwardDate, 'hh:mm a')}
                    </span>
                  </td>

                  {/* Actions Dropdown */}
                  <td className="py-3 px-3 text-center relative">
                    <button
                      type="button"
                      onClick={(e) => toggleMenu(e, r._id)}
                      className="p-1 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                      title="Receipt Actions"
                    >
                      <MoreVertical size={15} />
                    </button>

                    {activeMenuId === r._id && (
                      <>
                        <div className="fixed inset-0 z-30" onClick={() => setActiveMenuId(null)} />
                        <div className="absolute right-3 top-8 w-48 bg-white rounded-xl shadow-xl border border-slate-200 py-1.5 z-40 text-left text-xs animate-scale-in">
                          <button
                            type="button"
                            onClick={() => {
                              setActiveMenuId(null);
                              onViewDetails(r);
                            }}
                            className="w-full px-3 py-1.5 hover:bg-slate-50 flex items-center gap-2 text-slate-700 font-semibold transition-colors"
                          >
                            <Eye size={13} className="text-brand-denim" />
                            <span>View Details & Print</span>
                          </button>

                          {isApproved ? (
                            <button
                              type="button"
                              disabled
                              className="w-full px-3 py-1.5 flex items-center gap-2 text-slate-400 font-medium cursor-not-allowed opacity-60"
                            >
                              <Lock size={13} />
                              <span>Edit (Locked)</span>
                            </button>
                          ) : isCancelled ? (
                            <button
                              type="button"
                              disabled
                              className="w-full px-3 py-1.5 flex items-center gap-2 text-slate-400 font-medium cursor-not-allowed opacity-60"
                            >
                              <Ban size={13} />
                              <span>Edit (Cancelled)</span>
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                setActiveMenuId(null);
                                onEditReceipt(r);
                              }}
                              className="w-full px-3 py-1.5 hover:bg-slate-50 flex items-center gap-2 text-blue-700 font-semibold transition-colors"
                            >
                              <Edit2 size={13} />
                              <span>Edit Receipt</span>
                            </button>
                          )}

                          {!isApproved && !isCancelled && onApproveReceipt && (
                            <button
                              type="button"
                              onClick={() => {
                                setActiveMenuId(null);
                                onApproveReceipt(r);
                              }}
                              className="w-full px-3 py-1.5 hover:bg-emerald-50 flex items-center gap-2 text-emerald-700 font-bold transition-colors"
                            >
                              <CheckCircle2 size={13} />
                              <span>Approve Receipt</span>
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => {
                              setActiveMenuId(null);
                              onDownloadPdf(r);
                            }}
                            className="w-full px-3 py-1.5 hover:bg-slate-50 flex items-center gap-2 text-slate-700 font-medium transition-colors"
                          >
                            <Download size={13} className="text-slate-500" />
                            <span>Download PDF</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              setActiveMenuId(null);
                              onPrintReceipt(r);
                            }}
                            className="w-full px-3 py-1.5 hover:bg-slate-50 flex items-center gap-2 text-slate-700 font-medium transition-colors"
                          >
                            <Printer size={13} className="text-slate-500" />
                            <span>Print Voucher</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              setActiveMenuId(null);
                              onViewAudit(r);
                            }}
                            className="w-full px-3 py-1.5 hover:bg-slate-50 flex items-center gap-2 text-slate-700 font-medium transition-colors"
                          >
                            <History size={13} className="text-slate-500" />
                            <span>Audit History</span>
                          </button>

                          {!isCancelled && onCancelReceipt && (
                            <button
                              type="button"
                              onClick={() => {
                                setActiveMenuId(null);
                                onCancelReceipt(r);
                              }}
                              className="w-full px-3 py-1.5 hover:bg-rose-50 flex items-center gap-2 text-rose-600 font-semibold border-t border-slate-100 transition-colors"
                            >
                              <Ban size={13} />
                              <span>Cancel Receipt</span>
                            </button>
                          )}
                        </div>
                      </>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default AllReceiptsFlatView;

