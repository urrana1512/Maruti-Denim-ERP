import React from 'react';
import { Layers, ListFilter } from 'lucide-react';

const ViewModeControl = ({ viewMode, onChange, totalGroups = 0, totalReceipts = 0 }) => {
  return (
    <div className="inline-flex p-1 bg-slate-100/90 rounded-xl border border-slate-200/80 shadow-2xs">
      <button
        type="button"
        onClick={() => onChange('grouped')}
        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
          viewMode === 'grouped'
            ? 'bg-white text-brand-navy shadow-sm border border-slate-200/60'
            : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/50'
        }`}
      >
        <Layers size={14} className={viewMode === 'grouped' ? 'text-brand-denim' : 'text-slate-400'} />
        <span>Gate Pass-wise View</span>
        <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-extrabold ${
          viewMode === 'grouped' ? 'bg-brand-denim/10 text-brand-denim' : 'bg-slate-200 text-slate-500'
        }`}>
          {totalGroups}
        </span>
      </button>

      <button
        type="button"
        onClick={() => onChange('flat')}
        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
          viewMode === 'flat'
            ? 'bg-white text-brand-navy shadow-sm border border-slate-200/60'
            : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/50'
        }`}
      >
        <ListFilter size={14} className={viewMode === 'flat' ? 'text-brand-denim' : 'text-slate-400'} />
        <span>All Receipts View</span>
        <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-extrabold ${
          viewMode === 'flat' ? 'bg-brand-denim/10 text-brand-denim' : 'bg-slate-200 text-slate-500'
        }`}>
          {totalReceipts}
        </span>
      </button>
    </div>
  );
};

export default ViewModeControl;

