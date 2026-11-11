import React from 'react';
import { Calendar, Package, FileText, CheckCircle2, Clock, AlertCircle } from 'lucide-react';
import { safeFormatDate } from '../../../utils/dateUtils';
import { formatINR } from '../../../utils/gstCalculator';

const QuickPeekPopover = ({ receipt, children }) => {
  const [visible, setVisible] = React.useState(false);
  const timeoutRef = React.useRef(null);

  const handleMouseEnter = () => {
    timeoutRef.current = setTimeout(() => {
      setVisible(true);
    }, 280);
  };

  const handleMouseLeave = () => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    setVisible(false);
  };

  if (!receipt) return children;

  const isApproved = String(receipt.status || '').toUpperCase() === 'APPROVED' || receipt.isApproved;
  const isCancelled = String(receipt.status || '').toUpperCase() === 'CANCELLED';

  return (
    <div className="relative inline-block" onMouseEnter={handleMouseEnter} onMouseLeave={handleMouseLeave}>
      {children}

      {visible && (
        <div 
          className="absolute z-50 bottom-full left-0 mb-2 w-72 bg-white rounded-xl shadow-xl border border-slate-200 p-3.5 text-xs text-slate-700 pointer-events-none transform -translate-x-2 animate-fadeIn"
          style={{
            animationDuration: '180ms',
            filter: 'drop-shadow(0 10px 15px rgba(15, 23, 42, 0.08))'
          }}
        >
          {/* Header */}
          <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-100">
            <span className="font-extrabold text-brand-navy text-xs">
              {receipt.inwardNumber}
            </span>
            {isApproved ? (
              <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                <CheckCircle2 size={11} /> Approved
              </span>
            ) : isCancelled ? (
              <span className="inline-flex items-center gap-1 text-[10px] font-bold text-rose-700 bg-rose-50 px-2 py-0.5 rounded-full border border-rose-200">
                <AlertCircle size={11} /> Cancelled
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200">
                <Clock size={11} /> Pending
              </span>
            )}
          </div>

          {/* Key Quick Details */}
          <div className="grid grid-cols-2 gap-2 text-[11px] mb-2.5">
            <div>
              <span className="text-slate-400 block text-[10px]">Inward Date</span>
              <span className="font-semibold text-slate-700 flex items-center gap-1 mt-0.5">
                <Calendar size={11} className="text-brand-denim" />
                {safeFormatDate(receipt.inwardDate || receipt.createdAt, 'dd MMM yyyy')}
              </span>
            </div>
            <div>
              <span className="text-slate-400 block text-[10px]">Gate Entry No</span>
              <span className="font-semibold text-slate-700 truncate block mt-0.5">
                {receipt.gateEntryNumber || 'N/A'}
              </span>
            </div>
            <div>
              <span className="text-slate-400 block text-[10px]">Challan / Invoice</span>
              <span className="font-semibold text-slate-700 truncate block mt-0.5">
                {receipt.challanInvoiceNumber || 'N/A'}
              </span>
            </div>
            <div>
              <span className="text-slate-400 block text-[10px]">Grand Total</span>
              <span className="font-extrabold text-brand-navy block mt-0.5">
                {formatINR(receipt.grandTotal || 0)}
              </span>
            </div>
          </div>

          {/* Items Summary */}
          <div className="bg-slate-50 rounded-lg p-2 border border-slate-100 text-[10px] space-y-1">
            <div className="flex items-center justify-between text-slate-500 font-medium">
              <span>Items in Receipt:</span>
              <strong className="text-slate-700 font-bold">{receipt.itemsCount || receipt.items?.length || 0} Items</strong>
            </div>
            <div className="flex items-center justify-between text-slate-500 font-medium">
              <span>Total Received Qty:</span>
              <strong className="text-brand-navy font-extrabold">{receipt.totalQuantity || 0} Units</strong>
            </div>
          </div>

          {/* Popover Arrow Indicator */}
          <div className="absolute top-full left-6 -mt-1 w-2.5 h-2.5 bg-white border-r border-b border-slate-200 transform rotate-45" />
        </div>
      )}
    </div>
  );
};

export default QuickPeekPopover;

