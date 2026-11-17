import React, { useState, useEffect } from 'react';
import { Filter, RefreshCw, FileSpreadsheet, Printer, Search, Calendar } from 'lucide-react';
import { safeFormatDate } from '../../utils/dateUtils';

const ReportFilters = ({
  activeTab,
  parties = [],
  filters,
  onFilterChange,
  onApply,
  onReset,
  onExportExcel,
  onExportPdf,
  isExporting
}) => {
  const [datePreset, setDatePreset] = useState('This Month');

  // Handle Preset Date calculation (Indian Financial Year starts Apr 1)
  const applyPreset = (preset) => {
    setDatePreset(preset);
    const now = new Date();
    let from = '';
    let to = '';

    const formatDateStr = (d) => d.toISOString().split('T')[0];

    switch (preset) {
      case 'Today': {
        from = formatDateStr(now);
        to = formatDateStr(now);
        break;
      }
      case 'Yesterday': {
        const y = new Date(now);
        y.setDate(y.getDate() - 1);
        from = formatDateStr(y);
        to = formatDateStr(y);
        break;
      }
      case 'This Week': {
        const first = new Date(now);
        const day = first.getDay(); // 0: Sun, 1: Mon
        const diff = first.getDate() - day + (day === 0 ? -6 : 1); // Monday
        const monday = new Date(first.setDate(diff));
        from = formatDateStr(monday);
        to = formatDateStr(now);
        break;
      }
      case 'This Month': {
        const firstDay = new Date(now.getFullYear(), now.getMonth(), 1);
        from = formatDateStr(firstDay);
        to = formatDateStr(now);
        break;
      }
      case 'Previous Month': {
        const firstPrev = new Date(now.getFullYear(), now.getMonth() - 1, 1);
        const lastPrev = new Date(now.getFullYear(), now.getMonth(), 0);
        from = formatDateStr(firstPrev);
        to = formatDateStr(lastPrev);
        break;
      }
      case 'This Financial Year': {
        const currentYear = now.getFullYear();
        const currentMonth = now.getMonth(); // 0-indexed (0: Jan, 3: Apr)
        const fyStartYear = currentMonth >= 3 ? currentYear : currentYear - 1;
        const fyStart = new Date(fyStartYear, 3, 1); // April 1st
        const fyEnd = new Date(fyStartYear + 1, 2, 31); // March 31st
        from = formatDateStr(fyStart);
        to = formatDateStr(now < fyEnd ? now : fyEnd);
        break;
      }
      case 'All Time': {
        from = '';
        to = '';
        break;
      }
      case 'Custom Range':
      default:
        return;
    }

    onFilterChange('fromDate', from);
    onFilterChange('toDate', to);
  };

  useEffect(() => {
    // Set default preset on load: All Time so historical Gate Passes are immediately visible
    applyPreset('All Time');
  }, []);

  const isInwardReport = activeTab === 'material-inward';
  const dateLabel = isInwardReport ? 'Material Inward Date' : 'Gate Pass Date';

  return (
    <div className="bg-surface-card border border-border-subtle rounded-xl p-4 sm:p-6 shadow-sm space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border-subtle pb-3">
        <div className="flex items-center space-x-2 text-brand-navy font-bold text-sm sm:text-base">
          <Filter size={18} className="text-brand-denim" />
          <span>Filter Parameters</span>
        </div>
        
        {/* Preset Selector Badges */}
        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          {['All Time', 'Today', 'Yesterday', 'This Week', 'This Month', 'Previous Month', 'This Financial Year', 'Custom Range'].map(p => (
            <button
              key={p}
              type="button"
              onClick={() => applyPreset(p)}
              className={`px-3 py-1 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                datePreset === p 
                  ? 'bg-[#111827] text-white font-bold shadow-xs' 
                  : 'bg-[#F6F8FA] text-[#6B7280] hover:bg-[#EBEFF2] hover:text-[#111827] border border-[#EBEFF2]'
              }`}
            >
              {p}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 text-xs sm:text-sm">
        {/* From Date */}
        <div>
          <label className="block font-semibold text-slate-700 mb-1 flex items-center">
            <Calendar size={14} className="mr-1 text-slate-400" />
            {dateLabel} (From)
          </label>
          <input
            type="date"
            value={filters.fromDate || ''}
            onChange={(e) => {
              setDatePreset('Custom Range');
              onFilterChange('fromDate', e.target.value);
            }}
            className="w-full px-3 py-2 border border-border-subtle rounded-lg bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-brand-denim"
          />
        </div>

        {/* To Date */}
        <div>
          <label className="block font-semibold text-slate-700 mb-1 flex items-center">
            <Calendar size={14} className="mr-1 text-slate-400" />
            {dateLabel} (To)
          </label>
          <input