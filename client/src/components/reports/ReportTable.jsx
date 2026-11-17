import React from 'react';
import { safeFormatDate } from '../../utils/dateUtils';
import { formatINR } from '../../utils/gstCalculator';
import { ChevronLeft, ChevronRight, FileX } from 'lucide-react';

const ReportTable = ({
  activeTab,
  records = [],
  pagination = {},
  onPageChange,
  onPageSizeChange,
  isLoading
}) => {
  if (isLoading) {
    return (
      <div className="bg-surface-card border border-border-subtle rounded-xl p-12 text-center shadow-sm">
        <div className="inline-block animate-spin rounded-full h-8 w-8 border-4 border-brand-denim border-t-transparent mb-3"></div>
        <p className="text-sm font-semibold text-slate-600">Generating report data...</p>
      </div>
    );
  }

  if (!records || records.length === 0) {
    return (
      <div className="bg-surface-card border border-border-subtle rounded-xl p-12 text-center shadow-sm">
        <FileX size={40} className="mx-auto text-slate-300 mb-3" />
        <h3 className="text-base font-bold text-slate-700">No records found</h3>
        <p className="text-xs text-slate-500 mt-1">No data matches the selected filter criteria. Try adjusting your filter parameters.</p>
      </div>
    );
  }

  const { currentPage = 1, pageSize = 25, totalPages = 1, totalItems = 0 } = pagination;
  const startSr = (currentPage - 1) * pageSize;

  const renderStatusBadge = (status, type = 'gp') => {
    if (!status) return '-';

    const upper = String(status).toUpperCase().trim();
    let color = 'bg-slate-100 text-slate-700';
    if (upper === 'OPEN' || upper === 'PENDING' || upper === 'PENDING_APPROVAL') color = 'bg-amber-100 text-amber-800 border border-amber-200 font-bold';
    if (upper === 'APPROVED' || upper === 'CLOSED' || upper === 'FULLY_RETURNED') color = 'bg-emerald-100 text-emerald-800 border border-emerald-200 font-bold';
    if (upper === 'PARTIALLY_RETURNED') color = 'bg-blue-100 text-blue-800 border border-blue-200 font-bold';
    if (upper === 'CANCELLED') color = 'bg-red-100 text-red-800 border border-red-200 font-bold';

    return (
      <span className={`px-2.5 py-0.5 text-[11px] font-bold rounded-full inline-block ${color}`}>
        {status}
      </span>
    );
  };

  return (
    <div className="bg-surface-card border border-border-subtle rounded-xl shadow-sm space-y-4 overflow-hidden">
      {/* Table Scroll Area */}
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs min-w-[900px]">
          <thead>
            <tr className="bg-brand-navy text-white font-semibold">
              <th className="p-3 text-center w-12 border-b border-brand-navy">Sr.</th>
              
              {activeTab === 'gate-pass' && (
                <>
                  <th className="p-3 border-b border-brand-navy">Gate Pass No.</th>
                  <th className="p-3 border-b border-brand-navy text-center">Date</th>
                  <th className="p-3 border-b border-brand-navy">Party / Company</th>
                  <th className="p-3 border-b border-brand-navy">Purpose</th>
                  <th className="p-3 border-b border-brand-navy text-right">Total Qty</th>
                  <th className="p-3 border-b border-brand-navy">Created By</th>
                  <th className="p-3 border-b border-brand-navy text-center">Approval</th>
                  <th className="p-3 border-b border-brand-navy text-center">GP Status</th>
                  <th className="p-3 border-b border-brand-navy text-center">Return Status</th>
                </>
              )}

              {activeTab === 'material-inward' && (
                <>
                  <th className="p-3 border-b border-brand-navy">Inward No.</th>
                  <th className="p-3 border-b border-brand-navy text-center">Inward Date & Time</th>
                  <th className="p-3 border-b border-brand-navy">Gate Pass No.</th>
                  <th className="p-3 border-b border-brand-navy">Party / Company</th>
                  <th className="p-3 border-b border-brand-navy text-right">Rec. Qty</th>
                  <th className="p-3 border-b border-brand-navy text-right">GST (₹)</th>
                  <th className="p-3 border-b border-brand-navy text-right">Grand Total (₹)</th>
                  <th className="p-3 border-b border-brand-navy">Remarks</th>
                </>
              )}

              {(activeTab === 'returnable-material' || activeTab === 'pending-returns') && (
                <>
                  <th className="p-3 border-b border-brand-navy">Gate Pass No.</th>
                  <th className="p-3 border-b border-brand-navy text-center">GP Date</th>
                  <th className="p-3 border-b border-brand-navy">Party / Company</th>
                  <th className="p-3 border-b border-brand-navy">Item Description</th>
                  <th className="p-3 border-b border-brand-navy text-right">GP Qty</th>
                  <th className="p-3 border-b border-brand-navy text-right">Pending Qty</th>
                  {activeTab === 'pending-returns' && <th className="p-3 border-b border-brand-navy text-center">Days Pending</th>}
                  <th className="p-3 border-b border-brand-navy text-center">Status</th>
                </>
              )}

              {activeTab === 'gate-pass-closure' && (
                <>
                  <th className="p-3 border-b border-brand-navy">Gate Pass No.</th>
                  <th className="p-3 border-b border-brand-navy text-center">GP Date</th>
                  <th className="p-3 border-b border-brand-navy">Party / Company</th>
                  <th className="p-3 border-b border-brand-navy text-right">Ret. Qty</th>
                  <th className="p-3 border-b border-brand-navy">Final Inward No.</th>
                  <th className="p-3 border-b border-brand-navy text-center">Days to Close</th>
                  <th className="p-3 border-b border-brand-navy text-center">Status</th>
                </>
              )}

              {activeTab === 'party-summary' && (
                <>
                  <th className="p-3 border-b border-brand-navy">Party / Company Name</th>
                  <th className="p-3 border-b border-brand-navy text-right">Total Passes</th>
                  <th className="p-3 border-b border-brand-navy text-right">Open</th>
                  <th className="p-3 border-b border-brand-navy text-right">Closed</th>
                  <th className="p-3 border-b border-brand-navy text-right">Pend. Qty</th>
                </>
              )}

              {activeTab === 'combined' && (
                <>
                  <th className="p-3 border-b border-brand-navy">Gate Pass No.</th>
                  <th className="p-3 border-b border-brand-navy text-center">GP Date</th>
                  <th className="p-3 border-b border-brand-navy">Party / Company</th>
                  <th className="p-3 border-b border-brand-navy">Item Description</th>
                  <th className="p-3 border-b border-brand-navy">Inward No.</th>
                  <th className="p-3 border-b border-brand-navy text-right">Rec. Qty</th>
                  <th className="p-3 border-b border-brand-navy text-right">Rate (₹)</th>
                  <th className="p-3 border-b border-brand-navy text-right">Taxable (₹)</th>
                  <th className="p-3 border-b border-brand-navy text-center">GST %</th>
                  <th className="p-3 border-b border-brand-navy text-right">GST (₹)</th>
                  <th className="p-3 border-b border-brand-navy text-right">Grand Total (₹)</th>
                  <th className="p-3 border-b border-brand-navy text-center">Status</th>
                </>
              )}
            </tr>