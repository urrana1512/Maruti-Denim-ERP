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