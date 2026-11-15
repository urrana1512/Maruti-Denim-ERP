import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { 
  ChevronDown, 
  ChevronUp, 
  Layers, 
  RotateCcw, 
  FileText,
  AlertCircle
} from 'lucide-react';
import ManageHeader from '../../components/material-inward/manage/ManageHeader';
import ManageKpiCards from '../../components/material-inward/manage/ManageKpiCards';
import ManageFilters from '../../components/material-inward/manage/ManageFilters';
import ViewModeControl from '../../components/material-inward/manage/ViewModeControl';
import GatePassGroupCard from '../../components/material-inward/manage/GatePassGroupCard';
import AllReceiptsFlatView from '../../components/material-inward/manage/AllReceiptsFlatView';
import GatePassHistoryTimelineModal from '../../components/material-inward/manage/GatePassHistoryTimelineModal';
import CancelReceiptModal from '../../components/material-inward/manage/CancelReceiptModal';

import GatePassPreviewModal from '../../components/gate-pass/GatePassPreviewModal';
import MaterialInwardPreviewModal from '../../components/material-inward/MaterialInwardPreviewModal';
import EditInwardModal from '../../components/material-inward/EditInwardModal';
import ApproveInwardConfirmModal from '../../components/material-inward/ApproveInwardConfirmModal';

import { materialInwardManageService } from '../../services/materialInwardManageService';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';

const ManageMaterialInward = () => {
  const navigate = useNavigate();
  const { user } = useAuth();

  // Primary Data State
  const [groups, setGroups] = useState([]);
  const [kpis, setKpis] = useState({});
  const [flatReceipts, setFlatReceipts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [lastUpdated, setLastUpdated] = useState(new Date());

  // View Mode: 'grouped' (Gate Pass-wise) | 'flat' (All Receipts)
  const [viewMode, setViewMode] = useState('grouped');

  // Expanded groups tracker (Set of Gate Pass IDs/Numbers)
  const [expandedGroupIds, setExpandedGroupIds] = useState(new Set());

  // Filters State
  const [filters, setFilters] = useState({
    search: '',
    returnStatus: 'ALL',
    gatePassStatus: 'ALL',
    receiptStatus: 'ALL',
    hasReceipts: 'ALL',
    isOverdue: 'ALL',
    vendor: 'ALL',
    startDate: '',
    endDate: '',
    sortBy: 'latest',
    page: 1,
    limit: 10
  });

  const [pagination, setPagination] = useState({
    currentPage: 1,
    totalPages: 1,
    totalGroups: 0,
    totalItems: 0,
    limit: 10
  });

  // Modal Selection States
  const [selectedGatePassForView, setSelectedGatePassForView] = useState(null);
  const [selectedReceiptForPreview, setSelectedReceiptForPreview] = useState(null);
  const [selectedReceiptForEdit, setSelectedReceiptForEdit] = useState(null);
  const [selectedReceiptForApprove, setSelectedReceiptForApprove] = useState(null);
  const [selectedReceiptForCancel, setSelectedReceiptForCancel] = useState(null);
  const [selectedGatePassForTimeline, setSelectedGatePassForTimeline] = useState(null);

  // Fetch Manage Data
  const fetchData = useCallback(async (isSilent = false) => {
    try {
      if (!isSilent) setLoading(true);
      else setIsRefreshing(true);

      const params = { ...filters };
      Object.keys(params).forEach(k => {
        if (params[k] === 'ALL' || params[k] === '') delete params[k];
      });

      if (viewMode === 'grouped') {
        const res = await materialInwardManageService.getManageData(params);
        if (res.success && res.data) {
          setGroups(res.data.groups || []);
          setKpis(res.data.kpis || {});
          setPagination(res.data.pagination || {});
        }
      } else {
        const res = await materialInwardManageService.getManageReceipts(params);
        if (res.success && res.data) {
          setFlatReceipts(res.data.receipts || []);
          setPagination(res.data.pagination || {});
        }
      }
      setLastUpdated(new Date());
    } catch (err) {
      console.error('Fetch Manage Material Inward Error:', err);
      toast.error(err.response?.data?.message || err.message || 'Failed to fetch material inward register.');
    } finally {
      setLoading(false);
      setIsRefreshing(false);
    }
  }, [filters, viewMode]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchData();
    }, 280);
    return () => clearTimeout(timer);
  }, [fetchData]);

  useEffect(() => {
    const handlePullRefresh = () => fetchData(true);
    window.addEventListener('maruti-pull-refresh', handlePullRefresh);
    return () => window.removeEventListener('maruti-pull-refresh', handlePullRefresh);
  }, [fetchData]);

  // Expand / Collapse Handlers
  const toggleGroupExpand = (gpId) => {
    setExpandedGroupIds(prev => {
      const next = new Set(prev);
      if (next.has(gpId)) next.delete(gpId);
      else next.add(gpId);
      return next;
    });
  };

  const expandAllGroups = () => {
    const allIds = new Set(groups.map(g => g._id || g.gatePassNumber));
    setExpandedGroupIds(allIds);
  };

  const collapseAllGroups = () => {
    setExpandedGroupIds(new Set());
  };

  // Filter handlers
  const handleFilterChange = (newFilters) => {
    setFilters(prev => ({
      ...prev,
      ...newFilters,
      page: 1 // Reset to page 1 on filter modification
    }));
  };

  const handleResetFilters = () => {
    setFilters({
      search: '',
      returnStatus: 'ALL',
      gatePassStatus: 'ALL',
      receiptStatus: 'ALL',
      hasReceipts: 'ALL',
      isOverdue: 'ALL',
      vendor: 'ALL',
      startDate: '',
      endDate: '',
      sortBy: 'latest',
      page: 1,
      limit: 10
    });
  };

  const handleKpiFilterClick = (filterKey, filterVal) => {
    if (filterKey === 'all') {
      handleResetFilters();
      return;
    }
    handleFilterChange({ [filterKey]: filterVal || 'ALL' });
  };

  // Count active filters
  const activeFilterCount = useMemo(() => {
    return [
      filters.returnStatus !== 'ALL',
      filters.gatePassStatus !== 'ALL',
      filters.receiptStatus !== 'ALL',
      filters.hasReceipts !== 'ALL',
      filters.isOverdue !== 'ALL',
      filters.vendor !== 'ALL',
      Boolean(filters.startDate),
      Boolean(filters.endDate),
      Boolean(filters.search)
    ].filter(Boolean).length;
  }, [filters]);

  // Excel Export Handler (Fetches ALL matching records)
  const handleExportExcel = async (exportType) => {
    try {
      toast.loading('Generating Excel register...', { id: 'export-toast' });
      const exportParams = { ...filters, limit: 'all', page: 1 };
      Object.keys(exportParams).forEach(k => {
        if (exportParams[k] === 'ALL' || exportParams[k] === '') delete exportParams[k];
      });

      const res = await materialInwardManageService.getManageData(exportParams);
      const allExportGroups = res.data?.groups || groups;

      await materialInwardManageService.exportManageExcel(allExportGroups, exportType);
      toast.success('Excel workbook downloaded successfully!', { id: 'export-toast' });
    } catch (err) {
      console.error('Excel Export Error:', err);
      toast.error('Failed to export Excel workbook.', { id: 'export-toast' });
    }
  };

  // PDF Download Handlers
  const handleDownloadGatePassPdf = async (gp) => {
    try {
      toast.loading(`Downloading Gate Pass PDF for ${gp.gatePassNumber}...`, { id: 'gp-pdf-toast' });
      const response = await api.get(`/gate-passes/${gp._id}/pdf`, { responseType: 'blob' });
      const blob = new Blob([response.data], { type: 'application/pdf' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `GatePass_${gp.gatePassNumber}.pdf`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
      toast.success(`Gate Pass ${gp.gatePassNumber} downloaded!`, { id: 'gp-pdf-toast' });
    } catch (err) {
      console.error('Download GP PDF Error:', err);
      toast.error('Failed to download Gate Pass PDF.', { id: 'gp-pdf-toast' });
    }
  };

  const handleDownloadReceiptPdf = async (receipt) => {
    try {
      toast.loading(`Downloading PDF for ${receipt.inwardNumber}...`, { id: 'mir-pdf-toast' });
      const response = await api.get(`/material-inward/${receipt._id}/pdf`, { responseType: 'blob' });
      const blob = new Blob([response.data], { type: 'application/pdf' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `MaterialInward_${receipt.inwardNumber}.pdf`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
      toast.success(`Material Inward ${receipt.inwardNumber} downloaded!`, { id: 'mir-pdf-toast' });
    } catch (err) {
      console.error('Download MIR PDF Error:', err);
      toast.error('Failed to download Receipt PDF.', { id: 'mir-pdf-toast' });
    }
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-6 animate-fadeIn">
      {/* 1. Page Header */}
      <ManageHeader
        onRefresh={() => fetchData(true)}
        isRefreshing={isRefreshing}
        lastUpdated={lastUpdated}
        onExport={handleExportExcel}
        totalRecords={kpis.totalGatePasses || groups.length}
      />

      {/* 2. Summary KPI Cards with Staggered Count-Up Animation */}
      <ManageKpiCards
        kpis={kpis}
        activeFilter={filters}
        onFilterClick={handleKpiFilterClick}
      />

      {/* 3. Search and Filters Drawer */}
      <ManageFilters
        filters={filters}
        onFilterChange={handleFilterChange}
        onResetFilters={handleResetFilters}
        activeFilterCount={activeFilterCount}
      />

      {/* 4. View Mode Segmented Control & Expand/Collapse All Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <ViewModeControl
          viewMode={viewMode}
          onChange={(newMode) => setViewMode(newMode)}
          totalGroups={kpis.totalGatePasses || groups.length}
          totalReceipts={kpis.totalReceipts || flatReceipts.length}
        />

        {viewMode === 'grouped' && groups.length > 0 && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={expandAllGroups}
              className="px-2.5 py-1 text-xs font-semibold text-slate-600 hover:text-brand-navy hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
            >
              Expand All
            </button>
            <span className="text-slate-300">|</span>
            <button
              type="button"
              onClick={collapseAllGroups}
              className="px-2.5 py-1 text-xs font-semibold text-slate-600 hover:text-brand-navy hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
            >
              Collapse All
            </button>
          </div>
        )}
      </div>

      {/* 5. Primary Register Content */}
      {viewMode === 'grouped' ? (
        /* =========================================================
           PRIMARY GATE PASS-WISE GROUPED VIEW
           ========================================================= */
        <div className="space-y-4">
          {loading ? (
            /* Loading Skeleton */
            <div className="space-y-4">
              {[1, 2, 3].map((n) => (
                <div key={n} className="bg-white rounded-xl border border-slate-200 p-5 shadow-2xs space-y-3 animate-pulse">
                  <div className="flex items-center justify-between">
                    <div className="h-5 w-40 bg-slate-200 rounded" />
                    <div className="h-5 w-24 bg-slate-200 rounded" />
                  </div>
                  <div className="h-4 w-72 bg-slate-100 rounded" />
                  <div className="h-2 w-full bg-slate-100 rounded" />
                </div>
              ))}
            </div>
          ) : groups.length === 0 ? (
            /* Empty State */
            <div className="bg-white rounded-xl border border-slate-200 p-12 text-center space-y-3">
              <div className="w-12 h-12 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">