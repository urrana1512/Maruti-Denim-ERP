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