import React, { useState, useEffect, useCallback } from 'react';
import { Search, ArrowRight, RefreshCw, CheckCircle2, Clock } from 'lucide-react';
import { gatePassService } from '../../services/gatePassService';

const GatePassSearch = ({ onSearch, onSelectDirect, loading, selectedGatePass }) => {
  const [gatePassNumber, setGatePassNumber] = useState('');
  const [returnablePasses, setReturnablePasses] = useState([]);
  const [loadingPasses, setLoadingPasses] = useState(false);

  const loadReturnablePasses = useCallback(async () => {
    try {
      setLoadingPasses(true);
      const res = await gatePassService.getAll();
      if (res.success && res.data) {
        // Filter for active, approved returnable passes ready for inward
        const eligible = res.data.filter(p => {
          const typeStr = String(p.type || p.passType || '').toUpperCase();
          const isReturnable = typeStr === 'RETURNABLE' || typeStr === '';
          const statusStr = String(p.status || p.gatePassStatus || '').toUpperCase();
          const approvalStr = String(p.approvalStatus || '').toUpperCase();
          const isApproved = statusStr === 'APPROVED' || approvalStr === 'APPROVED';
          const notCancelled = statusStr !== 'CANCELLED' && statusStr !== 'CLOSED';
          return isReturnable && isApproved && notCancelled;
        });
        setReturnablePasses(eligible);
      }
    } catch (err) {
      console.warn('Failed to load returnable gate pass list:', err);
    } finally {
      setLoadingPasses(false);
    }
  }, []);

  useEffect(() => {
    loadReturnablePasses();
    // Auto-poll every 6 seconds so approved gate passes reflect automatically
    const interval = setInterval(loadReturnablePasses, 6000);
    return () => clearInterval(interval);
  }, [loadReturnablePasses]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (gatePassNumber.trim()) {
      onSearch(gatePassNumber.trim());
    }
  };

  const handleDropdownSelect = (e) => {
    const value = e.target.value;
    if (value) {
      selectPassByNumber(value);
    }
  };

  const selectPassByNumber = (passNum) => {
    setGatePassNumber(passNum);
    const matched = returnablePasses.find(
      p => String(p.gatePassNumber || p.passNumber).toUpperCase() === String(passNum).toUpperCase()
    );
    if (matched && onSelectDirect) {
      onSelectDirect(matched);
    }
    if (onSearch) {
      onSearch(passNum);
    }
  };

  return (
    <div className="bg-surface-card rounded-xl border border-border-subtle p-5 shadow-sm space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-base font-bold text-brand-navy flex items-center">
            <Search size={18} className="mr-2 text-brand-denim" />
            Fetch Gate Pass for Material Inward
          </h2>
          <p className="text-slate-500 text-xs mt-0.5">
            Approved returnable gate passes automatically reflect here for inward recording.
          </p>
        </div>
        <button
          type="button"
          onClick={loadReturnablePasses}
          title="Refresh approved passes"
          className="flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors"
        >
          <RefreshCw size={13} className={loadingPasses ? 'animate-spin text-brand-denim' : 'text-slate-500'} />
          <span className="hidden sm:inline">Refresh</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
        {/* Text Input Search Form */}
        <form onSubmit={handleSubmit} className="md:col-span-7 flex gap-2">
          <div className="relative flex-1">
            <input
              type="text"
              placeholder="Enter GP No. e.g. GP-2026-0001"
              value={gatePassNumber}
              onChange={(e) => setGatePassNumber(e.target.value)}
              className="w-full pl-10 pr-3 py-2 bg-white border border-border-subtle rounded-lg text-sm text-slate-800 font-semibold focus:outline-none focus:ring-2 focus:ring-brand-denim uppercase"
            />
            <Search size={16} className="absolute left-3 top-3 text-slate-400 pointer-events-none" />
          </div>

          <button
            type="submit"
            disabled={loading || !gatePassNumber.trim()}
            className="flex items-center justify-center px-4 py-2 bg-brand-denim text-white text-xs sm:text-sm font-semibold rounded-lg hover:bg-brand-navy transition-colors disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap"
          >
            {loading ? (
              <>
                <RefreshCw size={15} className="mr-1.5 animate-spin" /> Fetching...
              </>
            ) : (
              <>
                Fetch Pass <ArrowRight size={15} className="ml-1.5" />
              </>
            )}
          </button>
        </form>

        {/* Or Divider */}
        <div className="md:col-span-1 text-center text-xs font-bold text-slate-400 uppercase">
          OR
        </div>

        {/* Dropdown Select */}
        <div className="md:col-span-4">
          <select
            onChange={handleDropdownSelect}
            value={selectedGatePass?.gatePassNumber || gatePassNumber || ''}
            disabled={loading || loadingPasses}
            className="w-full py-2 px-3 bg-slate-50 border border-border-subtle rounded-lg text-xs sm:text-sm text-slate-700 font-medium focus:outline-none focus:ring-2 focus:ring-brand-denim cursor-pointer"
          >
            <option value="">
              {returnablePasses.length > 0 ? `-- Select Approved Pass (${returnablePasses.length}) --` : '-- No Approved Passes Pending Inward --'}
            </option>
            {returnablePasses.map((gp) => {
              const num = gp.gatePassNumber || gp.passNumber;
              const party = gp.partyName || gp.companyName || gp.vendorName || 'Vendor';
              return (
                <option key={gp._id || num} value={num}>
                  {num} ({party})
                </option>
              );
            })}
          </select>
        </div>
      </div>

      {/* Quick Select Badges for Recently Approved Gate Passes */}
      {returnablePasses.length > 0 && (
        <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1">
            <CheckCircle2 size={13} className="text-emerald-600" />
            Approved Passes Ready:
          </span>
          <div className="flex flex-wrap gap-1.5">
            {returnablePasses.slice(0, 5).map((gp) => {
              const num = gp.gatePassNumber || gp.passNumber;
              const party = gp.partyName || gp.companyName || gp.vendorName || 'Vendor';
              const isSelected = selectedGatePass?.gatePassNumber === num;
              return (
                <button
                  key={gp._id || num}
                  type="button"
                  onClick={() => selectPassByNumber(num)}
                  className={`inline-flex items-center px-2.5 py-1 rounded-md text-xs font-semibold transition-all ${
                    isSelected
                      ? 'bg-brand-denim text-white shadow-xs'
                      : 'bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100'
                  }`}
                >
                  <span className="font-bold mr-1">{num}</span>
                  <span className="text-[11px] opacity-80 truncate max-w-[120px]">({party})</span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

export default GatePassSearch;
