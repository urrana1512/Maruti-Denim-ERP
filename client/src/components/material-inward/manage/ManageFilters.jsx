import React, { useState } from 'react';
import { 
  Search, 
  Filter, 
  X, 
  RotateCcw, 
  Calendar, 
  ChevronDown, 
  Check, 
  Building2, 
  AlertTriangle 
} from 'lucide-react';
import { format, subDays, startOfMonth, endOfMonth, subMonths } from 'date-fns';

const ManageFilters = ({
  filters,
  onFilterChange,
  onResetFilters,
  vendors = [],
  activeFilterCount = 0
}) => {
  const [showAdvanced, setShowAdvanced] = useState(false);

  const applyPreset = (presetKey) => {
    const today = new Date();
    let start = '';
    let end = format(today, 'yyyy-MM-dd');

    if (presetKey === 'today') {
      start = format(today, 'yyyy-MM-dd');
    } else if (presetKey === 'last7') {
      start = format(subDays(today, 6), 'yyyy-MM-dd');
    } else if (presetKey === 'last30') {
      start = format(subDays(today, 29), 'yyyy-MM-dd');
    } else if (presetKey === 'thisMonth') {
      start = format(startOfMonth(today), 'yyyy-MM-dd');
      end = format(endOfMonth(today), 'yyyy-MM-dd');
    } else if (presetKey === 'lastMonth') {
      const prevMonth = subMonths(today, 1);
      start = format(startOfMonth(prevMonth), 'yyyy-MM-dd');
      end = format(endOfMonth(prevMonth), 'yyyy-MM-dd');
    }

    onFilterChange({ startDate: start, endDate: end });
  };

  const removeFilter = (key, defaultVal = 'ALL') => {
    onFilterChange({ [key]: defaultVal });
  };

  return (
    <div className="bg-white rounded-xl border border-slate-200/90 p-3.5 sm:p-4 shadow-2xs space-y-3">
      {/* Search Bar & Quick Preset Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        {/* Global Search Input */}
        <div className="relative flex-1 min-w-[240px]">
          <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search GP No, MIR No, Gate Entry, Challan, Vendor, Item, Requester..."
            value={filters.search || ''}
            onChange={(e) => onFilterChange({ search: e.target.value })}
            className="w-full pl-9.5 pr-8 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium text-slate-800 placeholder-slate-400 focus:bg-white focus:outline-none focus:border-brand-denim focus:ring-1 focus:ring-brand-denim transition-all"
          />
          {filters.search && (
            <button
              type="button"
              onClick={() => onFilterChange({ search: '' })}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5"
            >
              <X size={14} />
            </button>
          )}
        </div>

        {/* Date Presets Row & Filter Toggle */}
        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          <span className="text-slate-400 text-[11px] font-semibold hidden sm:inline mr-1">Presets:</span>
          {[
            { id: 'today', label: 'Today' },
            { id: 'last7', label: 'Last 7 Days' },
            { id: 'last30', label: 'Last 30 Days' },
            { id: 'thisMonth', label: 'This Month' }
          ].map(p => (
            <button
              key={p.id}
              type="button"
              onClick={() => applyPreset(p.id)}
              className="px-2.5 py-1.5 rounded-lg text-[11px] font-bold bg-slate-100 hover:bg-slate-200/80 text-slate-700 transition-colors cursor-pointer"
            >
              {p.label}
            </button>
          ))}

          <button
            type="button"
            onClick={() => setShowAdvanced(prev => !prev)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold border transition-all cursor-pointer ${
              showAdvanced || activeFilterCount > 0
                ? 'bg-brand-denim text-white border-brand-denim shadow-2xs'
                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
            }`}
          >
            <Filter size={13} />
            <span>Filters</span>
            {activeFilterCount > 0 && (
              <span className="ml-1 w-4 h-4 rounded-full bg-white text-brand-denim text-[10px] font-extrabold flex items-center justify-center">
                {activeFilterCount}
              </span>
            )}
            <ChevronDown size={13} className={`transition-transform ${showAdvanced ? 'rotate-180' : ''}`} />
          </button>

          {activeFilterCount > 0 && (
            <button
              type="button"
              onClick={onResetFilters}
              title="Reset all filters"
              className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-bold text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
            >
              <RotateCcw size={12} />
              <span className="hidden sm:inline">Reset</span>
            </button>
          )}
        </div>
      </div>

      {/* Advanced Filter Controls Drawer */}
      {showAdvanced && (
        <div className="pt-3 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-2.5 animate-fadeIn">
          {/* Return Status Filter */}
          <div>
            <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
              Return Status
            </label>
            <select
              value={filters.returnStatus || 'ALL'}
              onChange={(e) => onFilterChange({ returnStatus: e.target.value })}
              className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold text-slate-700 focus:bg-white focus:outline-none focus:border-brand-denim"
            >
              <option value="ALL">All Return Statuses</option>
              <option value="NO_INWARD">No Inward Yet</option>
              <option value="PENDING">Pending Return</option>
              <option value="PARTIALLY_RETURNED">Partially Returned</option>
              <option value="FULLY_RETURNED">Fully Returned</option>
              <option value="CANCELLED">Cancelled</option>
            </select>
          </div>

          {/* Gate Pass Status Filter */}
          <div>
            <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
              Gate Pass Status
            </label>
            <select
              value={filters.gatePassStatus || 'ALL'}
              onChange={(e) => onFilterChange({ gatePassStatus: e.target.value })}
              className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold text-slate-700 focus:bg-white focus:outline-none focus:border-brand-denim"
            >
              <option value="ALL">All GP Statuses</option>
              <option value="OPEN">Open Gate Passes</option>
              <option value="CLOSED">Closed Gate Passes</option>
              <option value="CANCELLED">Cancelled Passes</option>
            </select>
          </div>

          {/* Receipt Status Filter */}
          <div>
            <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
              Receipt (MIR) Status
            </label>
            <select
              value={filters.receiptStatus || 'ALL'}
              onChange={(e) => onFilterChange({ receiptStatus: e.target.value })}
              className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold text-slate-700 focus:bg-white focus:outline-none focus:border-brand-denim"
            >
              <option value="ALL">All Receipts</option>
              <option value="APPROVED">Approved / Locked</option>
              <option value="PENDING">Pending Approval</option>
              <option value="CANCELLED">Cancelled Receipts</option>
            </select>
          </div>

          {/* Overdue Filter */}
          <div>
            <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
              Overdue Status
            </label>
            <select
              value={filters.isOverdue || 'ALL'}
              onChange={(e) => onFilterChange({ isOverdue: e.target.value })}
              className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold text-slate-700 focus:bg-white focus:outline-none focus:border-brand-denim"
            >
              <option value="ALL">All Schedules</option>
              <option value="yes">⚠️ Overdue Returns Only</option>
              <option value="no">On-Time / Active</option>
            </select>
          </div>

          {/* Start Date */}
          <div>
            <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
              From Date
            </label>
            <input
              type="date"
              value={filters.startDate || ''}
              onChange={(e) => onFilterChange({ startDate: e.target.value })}
              className="w-full px-2 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold text-slate-700 focus:bg-white focus:outline-none focus:border-brand-denim"
            />
          </div>

          {/* End Date */}
          <div>
            <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
              To Date
            </label>
            <input
              type="date"
              value={filters.endDate || ''}
              onChange={(e) => onFilterChange({ endDate: e.target.value })}
              className="w-full px-2 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold text-slate-700 focus:bg-white focus:outline-none focus:border-brand-denim"
            />
          </div>
        </div>
      )}

      {/* Active Filter Chips */}
      {activeFilterCount > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 pt-1">
          <span className="text-[11px] font-bold text-slate-400 mr-1">Active:</span>

          {filters.returnStatus && filters.returnStatus !== 'ALL' && (
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-brand-denim/10 text-brand-denim border border-brand-denim/20">
              Return: {filters.returnStatus}
              <button type="button" onClick={() => removeFilter('returnStatus')} className="hover:text-brand-navy">
                <X size={11} />
              </button>
            </span>
          )}

          {filters.gatePassStatus && filters.gatePassStatus !== 'ALL' && (
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-slate-100 text-slate-800 border border-slate-200">
              GP: {filters.gatePassStatus}
              <button type="button" onClick={() => removeFilter('gatePassStatus')} className="hover:text-slate-900">
                <X size={11} />
              </button>
            </span>
          )}

          {filters.receiptStatus && filters.receiptStatus !== 'ALL' && (
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">
              MIR: {filters.receiptStatus}
              <button type="button" onClick={() => removeFilter('receiptStatus')} className="hover:text-indigo-900">
                <X size={11} />
              </button>
            </span>
          )}

          {filters.isOverdue && filters.isOverdue !== 'ALL' && (
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
              Overdue: {filters.isOverdue === 'yes' ? 'Only Overdue' : 'On-Time'}
              <button type="button" onClick={() => removeFilter('isOverdue')} className="hover:text-rose-900">
                <X size={11} />
              </button>
            </span>
          )}

          {filters.hasReceipts && filters.hasReceipts !== 'ALL' && (
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-teal-50 text-teal-700 border border-teal-200">
              Receipts: {filters.hasReceipts === 'yes' ? 'With Receipts' : 'No Receipts'}
              <button type="button" onClick={() => removeFilter('hasReceipts')} className="hover:text-teal-900">
                <X size={11} />
              </button>
            </span>
          )}

          {(filters.startDate || filters.endDate) && (
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-50 text-amber-800 border border-amber-200">
              Date: {filters.startDate || 'Start'} to {filters.endDate || 'End'}
              <button type="button" onClick={() => onFilterChange({ startDate: '', endDate: '' })} className="hover:text-amber-950">
                <X size={11} />
              </button>
            </span>
          )}

          {filters.search && (
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-slate-100 text-slate-800 border border-slate-200">
              Search: "{filters.search}"
              <button type="button" onClick={() => onFilterChange({ search: '' })} className="hover:text-slate-900">
                <X size={11} />
              </button>
            </span>
          )}
        </div>
      )}
    </div>
  );
};

export default ManageFilters;

