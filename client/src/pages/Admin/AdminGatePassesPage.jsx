import React, { useState, useEffect } from 'react';
import { gatePassService } from '../../services/gatePassService';
import { adminService } from '../../services/adminService';
import { toast } from 'sonner';
import {
  Search,
  Eye,
  Printer,
  Lock,
  X,
  Calendar
} from 'lucide-react';

const AdminGatePassesPage = () => {
  const [gatePasses, setGatePasses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [passTypeFilter, setPassTypeFilter] = useState('ALL');

  // Modals state
  const [viewPass, setViewPass] = useState(null);
  const [forceClosePass, setForceClosePass] = useState(null);
  const [forceCloseReason, setForceCloseReason] = useState('');

  const fetchGatePasses = async (isSilent = false) => {
    if (!isSilent) setLoading(true);
    try {
      const res = await gatePassService.getGatePasses({
        search,
        status: statusFilter !== 'ALL' ? statusFilter : undefined,
        passType: passTypeFilter !== 'ALL' ? passTypeFilter : undefined
      });
      if (res.success) {
        setGatePasses(res.data || []);
      }
    } catch (err) {
      if (!isSilent) toast.error('Failed to load gate passes.');
    } finally {
      if (!isSilent) setLoading(false);
    }
  };

  useEffect(() => {
    fetchGatePasses(false);

    const intervalId = setInterval(() => {
      fetchGatePasses(true);
    }, 6000);

    const handleFocus = () => fetchGatePasses(true);
    window.addEventListener('focus', handleFocus);

    return () => {
      clearInterval(intervalId);
      window.removeEventListener('focus', handleFocus);
    };
  }, [statusFilter, passTypeFilter]);

  const handleSearch = (e) => {
    e.preventDefault();
    fetchGatePasses();
  };

  const handleForceCloseSubmit = async (e) => {
    e.preventDefault();
    if (!forceClosePass) return;
    try {
      const res = await adminService.forceCloseGatePass(forceClosePass._id, forceCloseReason);
      if (res.success) {
        toast.success(res.message);
        setForceClosePass(null);
        setForceCloseReason('');
        fetchGatePasses();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Error force closing gate pass.');
    }
  };

  const getStatusBadge = (gp) => {
    if (gp.status === 'cancelled' || gp.gatePassStatus === 'CANCELLED') {
      return <span className="px-2.5 py-1 text-xs font-bold rounded-full bg-rose-100 text-rose-800 border border-rose-300">Cancelled</span>;
    }
    if (gp.status === 'closed' || gp.returnStatus === 'FULLY_RETURNED') {
      return <span className="px-2.5 py-1 text-xs font-bold rounded-full bg-emerald-100 text-emerald-800 border border-emerald-300">Closed</span>;
    }
    if (gp.returnStatus === 'PARTIALLY_RETURNED') {
      return <span className="px-2.5 py-1 text-xs font-bold rounded-full bg-amber-100 text-amber-800 border border-amber-300">Partially Returned</span>;
    }
    return <span className="px-2.5 py-1 text-xs font-bold rounded-full bg-blue-100 text-blue-800 border border-blue-300">Active / Open</span>;
  };

  return (
    <div className="space-y-4 sm:space-y-6 min-w-0 max-w-full">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-brand-navy">Gate Pass Control Center</h1>
          <p className="text-slate-500 text-xs sm:text-sm mt-1">Full corporate view, PDF printing, audit trail, and logged Admin force closure</p>
        </div>
      </div>

      {/* Filter & Search */}
      <div className="bg-surface-card p-3 sm:p-4 rounded-xl border border-border-subtle shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-3">
        <form onSubmit={handleSearch} className="flex flex-1 items-center gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search Gate Pass #, Party Name, Item Description..."
              className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm border border-border-subtle rounded-md focus:ring-1 focus:ring-brand-denim outline-none"
            />
          </div>
          <button type="submit" className="px-4 py-2 bg-brand-navy text-white text-xs sm:text-sm font-semibold rounded-md hover:bg-slate-800">
            Search
          </button>
        </form>

        <div className="flex items-center gap-3">
          <select
            value={passTypeFilter}
            onChange={(e) => setPassTypeFilter(e.target.value)}
            className="px-3 py-1.5 text-xs sm:text-sm border border-border-subtle rounded-md bg-white text-slate-700 font-medium"
          >
            <option value="ALL">All Pass Types</option>
            <option value="Returnable">Returnable</option>
            <option value="Non-Returnable">Non-Returnable</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-1.5 text-xs sm:text-sm border border-border-subtle rounded-md bg-white text-slate-700 font-medium"
          >
            <option value="ALL">All Statuses</option>
            <option value="active">Active / Open</option>
            <option value="closed">Closed</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="bg-surface-card rounded-xl border border-border-subtle shadow-sm overflow-hidden min-w-0 max-w-full">
        {loading ? (
          <div className="p-12 text-center text-sm text-slate-500">Loading gate passes...</div>
        ) : gatePasses.length === 0 ? (
          <div className="p-12 text-center text-sm text-slate-500">No gate pass records found.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-border-subtle">
              <thead className="bg-surface-bg text-slate-500 font-semibold uppercase text-xs tracking-wider border-b border-border-subtle">
                <tr>
                  <th className="px-6 py-3 text-left">Gate Pass #</th>
                  <th className="px-6 py-3 text-left">Vendor / Party</th>
                  <th className="px-6 py-3 text-left">Type & Department</th>
                  <th className="px-6 py-3 text-left">Items Summary</th>
                  <th className="px-6 py-3 text-left">Status</th>
                  <th className="px-6 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-border-subtle text-sm text-slate-700">
                {gatePasses.map((gp) => (
                  <tr key={gp._id} className="hover:bg-slate-50 transition-colors">