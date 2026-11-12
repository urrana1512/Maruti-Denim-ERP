import React, { useState } from 'react';
import { 
  Package, 
  ChevronRight, 
  ChevronDown, 
  CheckCircle2, 
  Clock, 
  Layers, 
  ArrowUpRight,
  Calendar,
  FileText
} from 'lucide-react';
import { safeFormatDate } from '../../../utils/dateUtils';
import { formatINR } from '../../../utils/gstCalculator';

const ItemReturnSummary = ({ items = [] }) => {
  const [expandedItemId, setExpandedItemId] = useState(null);

  if (!items || items.length === 0) return null;

  const toggleItem = (itemId) => {
    setExpandedItemId(prev => (prev === itemId ? null : itemId));
  };

  return (
    <div className="bg-slate-50/70 rounded-xl border border-slate-200/90 p-4 space-y-3">
      {/* Title & context */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/70 pb-2.5">
        <div className="flex items-center gap-2">
          <Package size={15} className="text-brand-denim" />
          <h4 className="text-xs font-bold text-brand-navy uppercase tracking-wider">
            Item-Wise Return Breakdown ({items.length} Items)
          </h4>
        </div>
        <span className="text-[11px] text-slate-500 font-medium">
          Click an item to view receipt allocation history
        </span>
      </div>

      {/* Items list with segmented quantity progress bars */}
      <div className="space-y-2">
        {items.map((item, index) => {
          const orig = Number(item.originalQuantity || 0);
          const rec = Number(item.receivedQuantity || 0);
          const pending = Number(item.pendingQuantity || 0);
          const recPercent = orig > 0 ? Math.min(100, Math.round((rec / orig) * 100)) : 0;
          const isDone = item.returnStatus === 'FULLY_RETURNED' || pending <= 0;
          const isPartial = item.returnStatus === 'PARTIALLY_RETURNED' || (rec > 0 && pending > 0);
          const isExpanded = expandedItemId === (item.gatePassItemId || item._id);
          const allocations = item.allocations || [];

          return (
            <div 
              key={item.gatePassItemId || item._id || index}
              className={`rounded-lg border transition-all ${
                isDone 
                  ? 'bg-emerald-50/40 border-emerald-200/70' 
                  : isPartial 
                    ? 'bg-blue-50/40 border-blue-200/70' 
                    : 'bg-white border-slate-200/80 hover:border-slate-300'
              }`}
            >
              {/* Item Summary Row Header */}
              <div 
                onClick={() => toggleItem(item.gatePassItemId || item._id)}
                className="p-3 flex flex-col md:flex-row md:items-center justify-between gap-3 cursor-pointer select-none"
              >
                {/* Description & Category */}
                <div className="flex items-start gap-2.5 min-w-[200px] flex-1">
                  <div className="mt-0.5 text-slate-400">
                    {isExpanded ? (
                      <ChevronDown size={14} className="text-brand-denim transition-transform" />
                    ) : (
                      <ChevronRight size={14} className="transition-transform" />
                    )}
                  </div>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs font-bold text-slate-900">
                        {item.description}
                      </span>
                      {isDone ? (
                        <span className="inline-flex items-center gap-0.5 px-2 py-0.2 rounded text-[10px] font-extrabold bg-emerald-100 text-emerald-800 border border-emerald-300">
                          <CheckCircle2 size={10} /> Fully Returned
                        </span>
                      ) : isPartial ? (
                        <span className="inline-flex items-center gap-0.5 px-2 py-0.2 rounded text-[10px] font-bold bg-blue-100 text-blue-800 border border-blue-300">
                          <Clock size={10} /> Partially Returned
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-0.5 px-2 py-0.2 rounded text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-300">
                          Pending Return
                        </span>
                      )}
                    </div>
                    {item.category && (
                      <span className="text-[10px] font-medium text-slate-400 block mt-0.5">
                        {item.category} • Unit: {item.unit}
                      </span>
                    )}
                  </div>
                </div>

                {/* Segmented Horizontal Progress Visual Flow Bar */}
                <div className="w-full md:w-64 space-y-1">
                  <div className="flex items-center justify-between text-[11px] font-semibold">
                    <span className="text-slate-500">
                      Rec: <strong className="text-brand-navy font-bold">{rec}</strong> / {orig} {item.unit}
                    </span>
                    <span className={`text-[11px] font-extrabold ${isDone ? 'text-emerald-700' : 'text-brand-denim'}`}>
                      {recPercent}%
                    </span>
                  </div>

                  {/* Horizontal Segmented Bar */}
                  <div className="h-2 w-full bg-slate-200 rounded-full overflow-hidden flex shadow-inner">
                    <div 
                      className={`h-full transition-all duration-700 ease-out rounded-l-full ${
                        isDone ? 'bg-emerald-500' : 'bg-brand-denim'
                      }`}
                      style={{ width: `${recPercent}%` }}
                    />
                    <div 
                      className="h-full bg-amber-200/60 transition-all duration-700 ease-out"
                      style={{ width: `${100 - recPercent}%` }}
                    />
                  </div>

                  <div className="flex items-center justify-between text-[10px] text-slate-400">
                    <span>Issued: {orig}</span>
                    <span className={pending > 0 ? 'text-amber-700 font-bold' : 'text-emerald-700 font-bold'}>
                      Pending: {pending}
                    </span>
                  </div>
                </div>

                {/* Allocations quick counter */}
                <div className="text-right hidden sm:block min-w-[120px]">
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">
                    Receipt Trace
                  </span>
                  <span className="text-xs font-bold text-brand-navy">
                    {allocations.length} {allocations.length === 1 ? 'Inward Batch' : 'Inward Batches'}
                  </span>
                </div>
              </div>

              {/* Expandable Allocation History */}
              {isExpanded && (
                <div className="border-t border-slate-200/80 p-3 bg-white/90 rounded-b-lg space-y-2 animate-fadeIn">
                  <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-600">
                    <Layers size={13} className="text-brand-denim" />
                    <span>Receipt Inward Allocations for "{item.description}":</span>
                  </div>

                  {allocations.length === 0 ? (
                    <div className="p-3 bg-slate-50 rounded-lg text-center text-xs text-slate-400 italic">
                      No material inward receipts recorded for this item yet. Total {pending} {item.unit} pending.
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs border-collapse">
                        <thead>
                          <tr className="border-b border-slate-200 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                            <th className="pb-1.5 pl-2">Receipt No.</th>
                            <th className="pb-1.5">Inward Date</th>
                            <th className="pb-1.5">Challan / Invoice</th>
                            <th className="pb-1.5 text-center">Received Qty</th>
                            <th className="pb-1.5 text-right">Rate (₹)</th>
                            <th className="pb-1.5 text-right">Taxable</th>
                            <th className="pb-1.5 text-right pr-2">Total (₹)</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {allocations.map((al, aIdx) => (
                            <tr key={al.receiptId || aIdx} className="hover:bg-slate-50/80">
                              <td className="py-2 pl-2 font-extrabold text-brand-navy flex items-center gap-1">
                                <FileText size={12} className="text-brand-denim" />
                                {al.inwardNumber}
                              </td>
                              <td className="py-2 text-slate-600">
                                {safeFormatDate(al.inwardDate, 'dd-MM-yyyy')}
                              </td>
                              <td className="py-2 text-slate-600 font-medium">
                                {al.challanInvoiceNumber || '-'}
                              </td>
                              <td className="py-2 text-center font-extrabold text-brand-navy">
                                +{al.receivedQuantity} {item.unit}
                              </td>
                              <td className="py-2 text-right font-medium text-slate-600">
                                {al.rate > 0 ? Number(al.rate).toFixed(2) : '-'}
                              </td>
                              <td className="py-2 text-right text-slate-700 font-medium">
                                {formatINR(al.taxableAmount || 0)}
                              </td>
                              <td className="py-2 text-right font-bold text-slate-900 pr-2">
                                {formatINR(al.totalAmount || 0)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default ItemReturnSummary;

