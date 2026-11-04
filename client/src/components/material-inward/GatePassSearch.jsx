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