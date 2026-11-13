import React, { useState } from 'react';
import { 
  ChevronRight, 
  ChevronDown, 
  FileText, 
  MoreVertical, 
  Eye, 
  Download, 
  History, 
  Plus, 
  AlertTriangle, 
  CheckCircle2, 
  Clock, 
  Calendar, 
  User, 
  Building2, 
  Truck,
  Layers,
  ArrowRight
} from 'lucide-react';
import { safeFormatDate } from '../../../utils/dateUtils';
import ItemReturnSummary from './ItemReturnSummary';
import ReceiptRegisterTable from './ReceiptRegisterTable';

const GatePassGroupCard = ({
  gatePass,
  isExpanded = false,
  onToggleExpand,
  onViewGatePass,
  onDownloadGatePassPdf,
  onViewHistoryTimeline,
  onCreateInward,
  onViewReceiptDetails,
  onEditReceipt,
  onApproveReceipt,
  onCancelReceipt,
  onDownloadReceiptPdf,
  onPrintReceipt,
  onViewReceiptAudit
}) => {
  const [showMenu, setShowMenu] = useState(false);

  // Status Colors & Left Accent Bar
  const returnStatus = gatePass.returnStatus || 'NO_INWARD';
  const isOverdue = gatePass.isOverdue;

  let leftAccentColor = 'border-l-amber-500';
  let statusBadge = (
    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-amber-100 text-amber-800 border border-amber-300">
      <Clock size={11} /> Pending Return
    </span>
  );

  if (returnStatus === 'FULLY_RETURNED' || gatePass.gatePassStatus === 'CLOSED') {
    leftAccentColor = 'border-l-emerald-500';
    statusBadge = (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-100 text-emerald-800 border border-emerald-300">
        <CheckCircle2 size={11} className="text-emerald-600" /> Fully Returned
      </span>
    );
  } else if (returnStatus === 'PARTIALLY_RETURNED') {
    leftAccentColor = 'border-l-blue-600';
    statusBadge = (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-blue-100 text-blue-800 border border-blue-300">
        <Clock size={11} className="text-blue-600" /> Partially Returned
      </span>
    );
  } else if (returnStatus === 'CANCELLED' || gatePass.gatePassStatus === 'CANCELLED') {
    leftAccentColor = 'border-l-rose-500';
    statusBadge = (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-rose-100 text-rose-800 border border-rose-300">
        Cancelled
      </span>
    );
  } else if (returnStatus === 'NO_INWARD') {
    leftAccentColor = 'border-l-slate-400';
    statusBadge = (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700 border border-slate-300">
        No Inward Yet
      </span>
    );
  }

  const recPercentage = gatePass.returnPercentage || 0;
  const isEligibleForInward = gatePass.totalPendingQty > 0 && gatePass.gatePassStatus !== 'CANCELLED';

  return (
    <div 
      className={`bg-white rounded-xl border border-slate-200/90 shadow-2xs hover:shadow-sm transition-all duration-300 overflow-hidden border-l-4 ${leftAccentColor} ${
        isOverdue ? 'ring-1 ring-rose-300/60' : ''
      }`}
    >
      {/* Group Card Header (Sticky on long expanded view) */}
      <div 
        onClick={onToggleExpand}
        className="p-3.5 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 cursor-pointer select-none bg-white hover:bg-slate-50/50 transition-colors"
      >
        {/* Left Side: Chevron, Pass Number, Party, Badges & Overdue Alert */}
        <div className="flex items-start gap-3 flex-1 min-w-0">
          {/* Animated Smooth Rotating Expand/Collapse Chevron */}
          <div className="mt-0.5 p-1 rounded-lg bg-slate-100 text-slate-500 hover:bg-slate-200 transition-colors">
            <ChevronRight 
              size={16} 
              className={`transition-transform duration-300 ease-out ${isExpanded ? 'rotate-90 text-brand-denim' : ''}`}
            />
          </div>

          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-black text-sm sm:text-base text-brand-navy tracking-tight">
                {gatePass.gatePassNumber}
              </span>

              {statusBadge}

              {/* Overdue Alert Badge with subtle attention pulse */}
              {isOverdue && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-rose-100 text-rose-800 border border-rose-300 animate-pulse">
                  <AlertTriangle size={11} className="text-rose-600" />
                  {gatePass.daysOverdue} Days Overdue
                </span>
              )}

              {/* Receipts Logged Count Badge */}
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700 border border-slate-200">
                <Layers size={11} className="text-slate-500" />
                {gatePass.receiptCount || 0} {gatePass.receiptCount === 1 ? 'Receipt' : 'Receipts'}
              </span>

              {gatePass.hasChildMatch && (
                <span className="inline-flex items-center gap-1 px-2 py-0.2 rounded text-[10px] font-extrabold bg-amber-100 text-amber-900 border border-amber-300">
                  Search Matched in Receipt
                </span>
              )}
            </div>

            {/* Vendor & Metadata Row */}
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600 pt-0.5">
              <span className="font-bold text-slate-800 flex items-center gap-1">
                <Building2 size={13} className="text-brand-denim shrink-0" />
                {gatePass.partyName || gatePass.vendorName}
              </span>

              <span className="text-slate-400 font-medium flex items-center gap-1">
                <Calendar size={12} className="text-slate-400 shrink-0" />
                {safeFormatDate(gatePass.date || gatePass.createdAt, 'dd MMM yyyy')}
              </span>

              {gatePass.employeeName && (
                <span className="text-slate-500 font-medium hidden sm:flex items-center gap-1">
                  <User size={12} className="text-slate-400 shrink-0" />
                  {gatePass.employeeName}
                </span>
              )}

              {gatePass.department && (
                <span className="text-slate-500 font-medium hidden md:inline">
                  Dept: {gatePass.department}
                </span>
              )}

              {gatePass.vehicleNumber && (
                <span className="text-slate-500 font-medium hidden md:flex items-center gap-1">
                  <Truck size={12} className="text-slate-400 shrink-0" />
                  {gatePass.vehicleNumber}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Right Side: Quantity Summary & Animated Return Progress Indicator */}
        <div className="flex flex-wrap sm:flex-nowrap items-center gap-4 lg:gap-6 min-w-0">
          {/* Numbers: Issued / Received / Pending */}
          <div className="flex items-center gap-3 text-xs">
            <div className="bg-slate-50 px-2.5 py-1.5 rounded-lg border border-slate-200/80 text-center min-w-[64px]">
              <span className="text-[10px] text-slate-400 uppercase font-bold block">Issued</span>
              <span className="font-extrabold text-slate-800 text-xs">
                {gatePass.totalReturnableQty || 0}
              </span>
            </div>

            <div className="bg-emerald-50/60 px-2.5 py-1.5 rounded-lg border border-emerald-200 text-center min-w-[64px]">
              <span className="text-[10px] text-emerald-700 uppercase font-bold block">Received</span>
              <span className="font-black text-emerald-800 text-xs">
                {gatePass.totalReceivedQty || 0}
              </span>
            </div>

            <div className="bg-amber-50/60 px-2.5 py-1.5 rounded-lg border border-amber-200 text-center min-w-[64px]">
              <span className="text-[10px] text-amber-700 uppercase font-bold block">Pending</span>
              <span className="font-black text-amber-800 text-xs">
                {gatePass.totalPendingQty || 0}
              </span>
            </div>
          </div>

          {/* Animated Visual Progress Bar (fill width from 0 to target) */}
          <div className="w-full sm:w-36 space-y-1">
            <div className="flex items-center justify-between text-[11px] font-bold">
              <span className="text-slate-400 text-[10px] uppercase">Return Progress</span>
              <span className={`text-[11px] font-black ${recPercentage === 100 ? 'text-emerald-700' : 'text-brand-denim'}`}>
                {recPercentage}%
              </span>
            </div>
            <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden shadow-inner border border-slate-200/60">
              <div 
                className={`h-full transition-all duration-700 ease-out rounded-full ${
                  recPercentage === 100 
                    ? 'bg-emerald-500' 
                    : recPercentage > 0 
                      ? 'bg-brand-denim' 
                      : 'bg-transparent'
                }`}
                style={{ width: `${recPercentage}%` }}
              />
            </div>
          </div>

          {/* Parent Actions Dropdown */}
          <div className="relative" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              onClick={() => setShowMenu(prev => !prev)}
              className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
              title="Gate Pass Actions"
            >
              <MoreVertical size={16} />
            </button>

            {showMenu && (
              <>
                <div className="fixed inset-0 z-30" onClick={() => setShowMenu(false)} />
                <div className="absolute right-0 top-9 w-52 bg-white rounded-xl shadow-xl border border-slate-200 py-1.5 z-40 text-left text-xs animate-scale-in">
                  <div className="px-3 py-1.5 text-[10px] uppercase font-bold text-slate-400 tracking-wider border-b border-slate-100">
                    Gate Pass Actions
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setShowMenu(false);
                      onViewGatePass(gatePass);
                    }}
                    className="w-full px-3 py-2 hover:bg-slate-50 flex items-center gap-2 text-slate-700 font-semibold transition-colors"
                  >
                    <Eye size={13} className="text-brand-denim" />
                    <span>View Original Gate Pass</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setShowMenu(false);
                      onDownloadGatePassPdf(gatePass);
                    }}
                    className="w-full px-3 py-2 hover:bg-slate-50 flex items-center gap-2 text-slate-700 font-medium transition-colors"
                  >
                    <Download size={13} className="text-slate-500" />
                    <span>Download Gate Pass PDF</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setShowMenu(false);
                      onViewHistoryTimeline(gatePass);
                    }}
                    className="w-full px-3 py-2 hover:bg-slate-50 flex items-center gap-2 text-slate-700 font-medium transition-colors"
                  >
                    <History size={13} className="text-brand-denim" />
                    <span>Complete Receipt Timeline</span>
                  </button>

                  {isEligibleForInward && (
                    <button
                      type="button"
                      onClick={() => {
                        setShowMenu(false);
                        onCreateInward(gatePass);
                      }}
                      className="w-full px-3 py-2 hover:bg-emerald-50 flex items-center gap-2 text-emerald-700 font-bold border-t border-slate-100 transition-colors"
                    >
                      <Plus size={13} />
                      <span>Create Material Inward</span>
                    </button>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Expandable Section via CSS grid-template-rows smooth height transition */}
      <div 
        className="grid transition-all duration-300 ease-in-out border-t border-slate-100"
        style={{
          gridTemplateRows: isExpanded ? '1fr' : '0fr'
        }}
      >
        <div className="overflow-hidden">
          <div className="p-4 sm:p-6 bg-slate-50/50 space-y-5">
            {/* Item-Wise Return Breakdown with Segmented Horizontal Bars */}
            <ItemReturnSummary items={gatePass.items} />

            {/* Child Receipts Register Table with Tree Guide Line */}
            <ReceiptRegisterTable 
              gatePass={gatePass}
              receipts={gatePass.receipts}
              onViewDetails={onViewReceiptDetails}
              onEditReceipt={onEditReceipt}
              onApproveReceipt={onApproveReceipt}
              onCancelReceipt={onCancelReceipt}
              onDownloadPdf={onDownloadReceiptPdf}
              onPrintReceipt={onPrintReceipt}
              onViewAudit={onViewReceiptAudit}
              onCreateInward={() => onCreateInward(gatePass)}
            />
          </div>
        </div>
      </div>
    </div>
  );
};

export default GatePassGroupCard;

