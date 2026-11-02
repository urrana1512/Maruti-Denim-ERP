import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Plus, FileText, Download, Edit, Eye, Calendar, RotateCcw, Filter, ArrowRightLeft, History, X, Lock, CheckCircle, Ban, AlertTriangle } from 'lucide-react';
import { safeFormatDate } from '../../utils/dateUtils';
import { toast } from 'sonner';
import { gatePassService } from '../../services/gatePassService';
import GatePassPreviewModal from '../../components/gate-pass/GatePassPreviewModal';
import EditGatePassModal from '../../components/gate-pass/EditGatePassModal';
import InwardHistoryModal from '../../components/material-inward/InwardHistoryModal';
import { useAuth } from '../../context/AuthContext';

const ManageGatePass = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [gatePasses, setGatePasses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [passTypeFilter, setPassTypeFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [isFilterOpen, setIsFilterOpen] = useState(false);

  const [selectedGatePass, setSelectedGatePass] = useState(null);
  const [editingGatePass, setEditingGatePass] = useState(null);
  const [historyGatePass, setHistoryGatePass] = useState(null);

  // Approval & Cancel Modal States
  const [approvingGatePass, setApprovingGatePass] = useState(null);
  const [cancellingGatePass, setCancellingGatePass] = useState(null);
  const [cancelReason, setCancelReason] = useState('');
  const [isProcessingAction, setIsProcessingAction] = useState(false);

  const fetchGatePasses = async () => {
    try {
      setLoading(true);
      const params = {};
      if (search) params.search = search;
      if (passTypeFilter !== 'All') params.passType = passTypeFilter;
      if (statusFilter !== 'All') params.status = statusFilter;
      if (startDate) params.startDate = startDate;
      if (endDate) params.endDate = endDate;

      const res = await gatePassService.getAll(params);
      if (res.success) setGatePasses(res.data);
    } catch (error) {
      console.error('Fetch Gate Passes Error:', error);
      toast.error(error.response?.data?.message || error.message || 'Failed to fetch gate passes');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const delayDebounceFn = setTimeout(() => {
      fetchGatePasses();
    }, 350);
    return () => clearTimeout(delayDebounceFn);
  }, [search, passTypeFilter, statusFilter, startDate, endDate]);

  useEffect(() => {
    const handlePullRefresh = () => fetchGatePasses();
    window.addEventListener('maruti-pull-refresh', handlePullRefresh);
    return () => window.removeEventListener('maruti-pull-refresh', handlePullRefresh);
  });

  const handleResetFilters = () => {
    setSearch('');
    setPassTypeFilter('All');
    setStatusFilter('All');
    setStartDate('');
    setEndDate('');
  };

  const activeFilterCount = [
    passTypeFilter !== 'All',
    statusFilter !== 'All',
    Boolean(startDate),
    Boolean(endDate)
  ].filter(Boolean).length;

  const handleConfirmApprove = async () => {
    if (!approvingGatePass) return;
    try {
      setIsProcessingAction(true);
      const res = await gatePassService.approve(approvingGatePass._id, {
        approvedBy: user?.name || user?.username || 'Store Manager',
        approvedByDesignation: user?.designation || user?.roleName || ''
      });
      if (res.success) {
        const isReturnable = String(approvingGatePass.type || approvingGatePass.passType || '').toUpperCase() === 'RETURNABLE';
        toast.success(
          isReturnable
            ? `Gate Pass ${approvingGatePass.gatePassNumber} approved and now available on Material Inward page!`
            : `Gate Pass ${approvingGatePass.gatePassNumber} approved successfully.`
        );
        setApprovingGatePass(null);
        fetchGatePasses();
      }
    } catch (error) {
      console.error('Approve Gate Pass Error:', error);
      toast.error(error.response?.data?.message || error.message || 'Failed to approve gate pass');
    } finally {
      setIsProcessingAction(false);
    }
  };

  const handleConfirmCancel = async () => {
    if (!cancellingGatePass) return;
    if (!cancelReason.trim()) {
      toast.error('Please enter a cancellation reason.');
      return;
    }
    try {
      setIsProcessingAction(true);
      const res = await gatePassService.cancel(cancellingGatePass._id, {
        cancelReason: cancelReason.trim(),
        cancelledBy: user?.name || user?.username || 'Store Manager',
        cancelledByDesignation: user?.designation || user?.roleName || ''
      });
      if (res.success) {
        toast.success(`Gate Pass ${cancellingGatePass.gatePassNumber} cancelled successfully.`);
        setCancellingGatePass(null);
        setCancelReason('');
        fetchGatePasses();
      }
    } catch (error) {
      console.error('Cancel Gate Pass Error:', error);
      toast.error(error.response?.data?.message || error.message || 'Failed to cancel gate pass');
    } finally {
      setIsProcessingAction(false);
    }
  };

  return (
    <div className="space-y-4 sm:space-y-6 min-w-0 max-w-full">
      {/* Header & Actions */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 sm:gap-4 min-w-0 max-w-full">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-brand-navy">Manage Gate Pass</h1>
          <p className="text-slate-500 text-xs sm:text-sm mt-1">View, search, approve and manage gate passes with strict transaction integrity.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          <button
            onClick={() => navigate('/material-inward')}
            className="flex-1 sm:flex-none flex items-center justify-center px-3.5 py-2 bg-emerald-600 text-white text-xs sm:text-sm font-semibold rounded-md hover:bg-emerald-700 transition-colors shadow-sm whitespace-nowrap"
          >
            <ArrowRightLeft size={16} className="mr-1.5" />
            Material Inward
          </button>
          <button
            onClick={() => navigate('/gate-pass/add')}
            className="flex-1 sm:flex-none flex items-center justify-center px-4 py-2 bg-brand-denim text-white text-xs sm:text-sm font-semibold rounded-md hover:bg-brand-navy transition-colors focus:ring-2 focus:ring-offset-2 focus:ring-brand-denim whitespace-nowrap"
          >
            <Plus size={16} className="mr-1.5" />
            Create Gate Pass
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 min-w-0 max-w-full">
        {[
          { label: 'Total Gate Passes', value: gatePasses.length, icon: FileText },
          { label: "Approved Passes", value: gatePasses.filter(gp => gp.approvalStatus === 'Approved').length, icon: CheckCircle },
          { label: 'Pending Returns', value: gatePasses.filter(gp => gp.passType === 'Returnable' && gp.returnStatus !== 'FULLY_RETURNED' && gp.gatePassStatus !== 'CANCELLED').length, icon: ArrowRightLeft },
          { label: 'Cancelled Passes', value: gatePasses.filter(gp => gp.gatePassStatus === 'CANCELLED').length, icon: Ban },
        ].map((stat, idx) => {
          const Icon = stat.icon;
          return (
            <div key={idx} className="bg-surface-card rounded-xl border border-border-subtle p-3.5 sm:p-5 shadow-sm flex items-center min-w-0">
              <div className="p-2 sm:p-3 bg-brand-denim-light rounded-full text-brand-denim mr-2.5 sm:mr-4 flex-shrink-0">
                <Icon size={18} />
              </div>
              <div className="min-w-0">
                <p className="text-[11px] sm:text-sm font-medium text-slate-500 truncate">{stat.label}</p>
                <h3 className="text-lg sm:text-2xl font-bold text-brand-navy truncate">{stat.value}</h3>
              </div>
            </div>
          );
        })}
      </div>

      {/* Search & Filter Toolbar */}
      <div className="bg-surface-card rounded-xl border border-border-subtle p-3 sm:p-4 shadow-sm space-y-3 min-w-0 max-w-full">
        <div className="flex items-center gap-2">
          {/* Search Input */}
          <div className="flex-1 flex items-center bg-surface-bg border border-border-subtle rounded-lg px-3 py-2 focus-within:ring-1 focus-within:ring-brand-denim">
            <Search size={16} className="text-slate-400 mr-2 flex-shrink-0" />
            <input
              type="text"
              placeholder="Search Gate Pass No, Party..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="bg-transparent border-none outline-none w-full text-xs sm:text-sm text-slate-700 min-w-0"
            />
          </div>

          {/* Filter Drawer Toggle Button */}
          <button
            onClick={() => setIsFilterOpen(!isFilterOpen)}
            className={`flex items-center px-3 py-2 border rounded-lg text-xs sm:text-sm font-semibold transition-all relative whitespace-nowrap ${
              activeFilterCount > 0 || isFilterOpen
                ? 'bg-brand-denim text-white border-brand-denim shadow-sm'
                : 'bg-white border-border-subtle text-slate-700 hover:bg-slate-50'
            }`}
          >
            <Filter size={16} className="mr-1.5" />
            Filters
            {activeFilterCount > 0 && (
              <span className="ml-1.5 px-1.5 py-0.2 text-[10px] font-extrabold bg-white text-brand-denim rounded-full">
                {activeFilterCount}
              </span>
            )}
          </button>
        </div>

        {/* Collapsible Filter Panel */}
        {isFilterOpen && (
          <div className="bg-slate-50 rounded-lg p-4 border border-slate-200 animate-fadeIn space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-2">
              <h4 className="text-xs font-bold text-brand-navy uppercase tracking-wider flex items-center">
                <Filter size={14} className="mr-1.5 text-brand-denim" /> Filter Gate Passes
              </h4>
              <button
                onClick={() => setIsFilterOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1"
              >
                <X size={16} />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Pass Type</label>
                <select
                  value={passTypeFilter}
                  onChange={(e) => setPassTypeFilter(e.target.value)}
                  className="w-full bg-white border border-border-subtle rounded-md px-3 py-1.5 text-xs text-slate-700 focus:outline-none focus:ring-1 focus:ring-brand-denim font-medium"
                >
                  <option value="All">All Pass Types</option>
                  <option value="Returnable">Returnable</option>
                  <option value="Non-Returnable">Non-Returnable</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Return Status</label>
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="w-full bg-white border border-border-subtle rounded-md px-3 py-1.5 text-xs text-slate-700 focus:outline-none focus:ring-1 focus:ring-brand-denim font-medium"
                >
                  <option value="All">All Return Statuses</option>
                  <option value="PENDING">Pending Return</option>
                  <option value="PARTIALLY_RETURNED">Partially Returned</option>
                  <option value="FULLY_RETURNED">Fully Returned</option>
                </select>