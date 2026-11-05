import React from 'react';
import { calculateLineItemGST, formatINR } from '../../utils/gstCalculator';
import { AlertCircle, CheckCircle2 } from 'lucide-react';

const ReturnableItemsTable = ({ items = [], onItemChange, taxType = 'CGST_SGST' }) => {
  if (!items || items.length === 0) return null;

  const completedCount = items.filter(it => (Number(it.pendingQuantity) || 0) <= 0).length;
  const allCompleted = completedCount === items.length;

  return (
    <div className="bg-surface-card rounded-lg border border-border-subtle p-4 sm:p-6 shadow-sm space-y-4">
      <div className="flex flex-wrap justify-between items-center border-b border-border-subtle pb-3 gap-2">
        <div>
          <h3 className="text-base font-bold text-brand-navy">Returnable Material Items</h3>
          <span className="text-xs text-slate-500 font-medium">
            Enter receive quantity, rate & GST for each item being returned.
          </span>
        </div>
        <div className="flex items-center gap-2">
          {completedCount > 0 && (
            <span className="inline-flex items-center px-2.5 py-1 text-xs font-bold rounded-full bg-emerald-100 text-emerald-800 border border-emerald-300">
              <CheckCircle2 size={13} className="mr-1 text-emerald-600" />
              {completedCount} of {items.length} Completed
            </span>
          )}
        </div>
      </div>

      {allCompleted && (
        <div className="p-3 bg-emerald-50 border border-emerald-300 rounded-lg text-xs font-bold text-emerald-900 flex items-center gap-2 shadow-sm">
          <CheckCircle2 size={16} className="text-emerald-600 flex-shrink-0" />
          <span>All returnable material items for this Gate Pass have been fully received and completed!</span>
        </div>
      )}

      <div className="overflow-x-auto max-w-full">
        <table className="w-full text-left border-collapse min-w-[850px]">
          <thead>
            <tr className="bg-surface-bg border-y border-border-subtle text-xs font-semibold text-slate-600">
              <th className="p-2.5 w-10 text-center">Sr.</th>
              <th className="p-2.5">Item Description</th>
              <th className="p-2.5 w-20 text-center">Original</th>
              <th className="p-2.5 w-20 text-center">Prev. Rec.</th>
              <th className="p-2.5 w-24 text-center text-brand-denim">Pending</th>
              <th className="p-2.5 w-16 text-center">Unit</th>
              <th className="p-2.5 w-28 text-center text-brand-navy">Receive Qty *</th>
              <th className="p-2.5 w-28">Rate (₹)</th>
              <th className="p-2.5 w-24">GST %</th>
              <th className="p-2.5 w-28 text-right">Taxable</th>
              <th className="p-2.5 w-32 text-right">Total (₹)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border-subtle text-xs">
            {items.map((item, index) => {
              const pending = Number(item.pendingQuantity) || 0;
              const isCompleted = pending <= 0;
              const receiveQty = Number(item.receiveQty ?? item.receivedQuantity) || 0;
              const isOverLimit = receiveQty > pending && !isCompleted;

              const categoryStr = String(item.category || '');
              const effectiveRate = Number(item.rate) || 0;

              const gstCalc = calculateLineItemGST({
                receivedQuantity: receiveQty,
                rate: effectiveRate,
                gstType: item.gstType || taxType || 'CGST_SGST',
                gstPercentage: item.gstPercentage ?? 18
              });

              const origQty = item.originalQuantity ?? item.quantity ?? 0;
              const prevRec = item.previouslyReceivedQuantity ?? item.receivedQuantitySoFar ?? 0;

              return (
                <tr 
                  key={item.originalItemId || item._id || index} 
                  className={`transition-colors ${
                    isCompleted 
                      ? 'bg-emerald-50/70 hover:bg-emerald-100/50' 
                      : isOverLimit 
                        ? 'bg-red-50/60' 
                        : 'hover:bg-slate-50'
                  }`}
                >
                  <td className="p-2.5 text-center text-slate-500 font-medium">{item.serialNumber || index + 1}</td>
                  <td className="p-2.5">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className={isCompleted ? "font-bold text-emerald-950 block" : "font-semibold text-slate-800 block"}>
                        {item.description}
                      </span>
                      {isCompleted && (
                        <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-extrabold bg-emerald-100 text-emerald-800 border border-emerald-300 whitespace-nowrap">
                          <CheckCircle2 size={11} className="mr-1 text-emerald-600" /> Done
                        </span>
                      )}
                    </div>
                    {item.category && <span className="text-[11px] text-slate-400 block mt-0.5">{item.category}</span>}
                  </td>
                  <td className="p-2.5 text-center font-medium text-slate-600">{origQty}</td>
                  <td className="p-2.5 text-center font-medium text-slate-600">{prevRec}</td>
                  
                  {/* Pending Qty */}
                  <td className="p-2.5 text-center">
                    {isCompleted ? (