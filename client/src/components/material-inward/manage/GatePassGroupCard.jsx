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