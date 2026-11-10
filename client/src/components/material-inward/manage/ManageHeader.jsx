import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Download, RefreshCw, FileSpreadsheet, ChevronDown, Check } from 'lucide-react';
import { safeFormatDate } from '../../../utils/dateUtils';

const ManageHeader = ({ onRefresh, isRefreshing, lastUpdated, onExport, totalRecords = 0 }) => {
  const navigate = useNavigate();
  const [showExportMenu, setShowExportMenu] = useState(false);
  const [justRefreshed, setJustRefreshed] = useState(false);

  const handleRefreshClick = async () => {
    if (onRefresh) {
      await onRefresh();
      setJustRefreshed(true);
      setTimeout(() => setJustRefreshed(false), 1500);
    }
  };

  return (
    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-2 border-b border-slate-200/80">
      {/* Title & Subtitle */}
      <div>
        <div className="flex items-center gap-2.5">
          <h1 className="text-xl sm:text-2xl font-black text-brand-navy tracking-tight">
            Manage Material Inward
          </h1>
          <span className="px-2.5 py-0.5 text-[11px] font-extrabold rounded-full bg-brand-denim/10 text-brand-denim border border-brand-denim/20">
            {totalRecords} Gate Passes
          </span>
        </div>
        <p className="text-xs sm:text-sm text-slate-500 font-medium mt-0.5">
          Manage all inward receipts organized by their original Gate Pass.
        </p>
      </div>

      {/* Action Buttons & Last Updated Indicator */}
      <div className="flex flex-wrap items-center gap-2.5">
        {/* Last Updated Timestamp with one-time pulse on refresh */}
        <div 
          className={`text-[11px] font-semibold text-slate-500 px-2.5 py-1.5 rounded-lg bg-slate-100/80 border border-slate-200/60 hidden sm:flex items-center gap-1.5 transition-all duration-300 ${
            justRefreshed ? 'ring-2 ring-emerald-500/30 bg-emerald-50 text-emerald-800 border-emerald-300 scale-102' : ''
          }`}
        >
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
          <span>Updated: {lastUpdated ? safeFormatDate(lastUpdated, 'hh:mm:ss a') : 'Just now'}</span>
        </div>

        {/* Refresh Button with Inline Spinner */}
        <button
          type="button"
          onClick={handleRefreshClick}
          disabled={isRefreshing}
          title="Refresh Material Inward Register"
          className="flex items-center justify-center p-2 sm:px-3 sm:py-2 text-xs font-bold text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg shadow-2xs hover:border-slate-300 transition-all cursor-pointer disabled:opacity-60"
        >
          <RefreshCw
            size={14}
            className={`transition-transform ${isRefreshing ? 'animate-spin text-brand-denim' : 'text-slate-500 hover:text-brand-navy'}`}
          />
          <span className="ml-1.5 hidden sm:inline">Refresh</span>
        </button>

        {/* Export Excel Dropdown */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setShowExportMenu(prev => !prev)}
            className="flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-emerald-800 bg-emerald-50 hover:bg-emerald-100/80 border border-emerald-200 rounded-lg shadow-2xs transition-all cursor-pointer"
          >
            <FileSpreadsheet size={14} className="text-emerald-700" />
            <span>Export Excel</span>
            <ChevronDown size={13} className={`text-emerald-700 transition-transform ${showExportMenu ? 'rotate-180' : ''}`} />
          </button>

          {showExportMenu && (
            <>
              <div className="fixed inset-0 z-30" onClick={() => setShowExportMenu(false)} />
              <div className="absolute right-0 mt-1.5 w-60 bg-white rounded-xl shadow-xl border border-slate-200 py-1.5 z-40 text-xs animate-scale-in">
                <div className="px-3 py-1.5 text-[10px] uppercase font-bold text-slate-400 tracking-wider border-b border-slate-100">
                  Export Options
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setShowExportMenu(false);
                    onExport('both');
                  }}
                  className="w-full text-left px-3 py-2 hover:bg-slate-50 flex items-center justify-between text-slate-700 font-semibold transition-colors"
                >
                  <div>
                    <span className="block font-bold text-brand-navy">Complete 3-Sheet Workbook</span>
                    <span className="text-[10px] text-slate-400 font-normal">Gate Passes, MIRs & Allocations</span>
                  </div>
                  <Check size={13} className="text-emerald-600" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowExportMenu(false);
                    onExport('gatepass');
                  }}
                  className="w-full text-left px-3 py-2 hover:bg-slate-50 text-slate-700 font-medium transition-colors"
                >
                  <span className="block font-semibold text-slate-800">Gate Pass Summary Only</span>
                  <span className="text-[10px] text-slate-400">1 row per Gate Pass register</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowExportMenu(false);
                    onExport('receipts');
                  }}
                  className="w-full text-left px-3 py-2 hover:bg-slate-50 text-slate-700 font-medium transition-colors"
                >
                  <span className="block font-semibold text-slate-800">Detailed Inward Receipts (MIR)</span>
                  <span className="text-[10px] text-slate-400">1 row per individual MIR</span>
                </button>
              </div>
            </>
          )}
        </div>

        {/* Primary Create New Inward Action Button */}
        <button
          type="button"
          onClick={() => navigate('/material-inward')}
          className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-extrabold text-white bg-brand-navy hover:bg-slate-900 rounded-lg shadow-sm hover:shadow-md transition-all cursor-pointer"
        >
          <Plus size={15} />
          <span>Create New Inward</span>
        </button>
      </div>
    </div>
  );
};

export default ManageHeader;

