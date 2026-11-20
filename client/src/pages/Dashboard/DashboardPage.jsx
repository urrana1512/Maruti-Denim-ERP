import React, { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { useAuth } from '../../context/AuthContext';

import GreetingHeader from '../../components/common/GreetingHeader';
import ActivityHeatmapChart from '../../components/common/ActivityHeatmapChart';
import StatusDonutChart from '../../components/common/StatusDonutChart';
import TaskApprovalCard from '../../components/common/TaskApprovalCard';
import ActivityTimelineCard from '../../components/common/ActivityTimelineCard';
import PendingReturnsCard from '../../components/common/PendingReturnsCard';

import KPICards from '../../components/dashboard/KPICards';
import DashboardFilters from '../../components/dashboard/DashboardFilters';
import QuickActions from '../../components/dashboard/QuickActions';
import ActionRequired from '../../components/dashboard/ActionRequired';
import OverdueReturnsTable from '../../components/dashboard/OverdueReturnsTable';
import VendorAnalytics from '../../components/dashboard/VendorAnalytics';
import ItemAnalytics from '../../components/dashboard/ItemAnalytics';
import RecentGatePasses from '../../components/dashboard/RecentGatePasses';
import RecentMaterialInward from '../../components/dashboard/RecentMaterialInward';

import { fetchDashboardOverview } from '../../services/dashboardService';

const DashboardPage = () => {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  const [filters, setFilters] = useState({
    range: searchParams.get('range') || 'last30days',
    fromDate: searchParams.get('fromDate') || '',
    toDate: searchParams.get('toDate') || '',
    vendor: searchParams.get('vendor') || 'All',
    department: searchParams.get('department') || 'All'
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [data, setData] = useState({
    summary: {},
    statusDistribution: [],
    gatePassTrends: [],
    materialReturnSummary: {},
    returnTrends: [],
    overdueReturns: [],
    vendorAnalytics: [],
    itemAnalytics: [],
    recentGatePasses: [],
    recentInwards: [],
    recentActivity: [],
    actionRequired: []
  });

  const loadData = useCallback(async (isSilent = false) => {
    if (!isSilent) setLoading(true);
    setError(null);

    try {
      const res = await fetchDashboardOverview(filters);
      if (res.success && res.data) {
        setData(res.data);
      } else {
        if (!isSilent) setError(res.message || 'Failed to load dashboard metrics');
      }
    } catch (err) {
      console.error('Error loading dashboard metrics:', err);
      if (!isSilent) setError(err.response?.data?.message || err.message || 'Network error fetching dashboard');
    } finally {
      if (!isSilent) setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    loadData(false);

    // Auto-refresh every 6 seconds for dynamic live updates
    const interval = setInterval(() => {
      loadData(true);
    }, 6000);

    const handleFocus = () => {
      loadData(true);
    };
    window.addEventListener('focus', handleFocus);
    window.addEventListener('maruti-pull-refresh', handleFocus);

    return () => {
      clearInterval(interval);
      window.removeEventListener('focus', handleFocus);
      window.removeEventListener('maruti-pull-refresh', handleFocus);
    };
  }, [loadData]);

  const handleFilterChange = (newFilters) => {
    setFilters(newFilters);
    const params = {};
    if (newFilters.range) params.range = newFilters.range;
    if (newFilters.fromDate) params.fromDate = newFilters.fromDate;
    if (newFilters.toDate) params.toDate = newFilters.toDate;
    if (newFilters.vendor && newFilters.vendor !== 'All') params.vendor = newFilters.vendor;
    if (newFilters.department && newFilters.department !== 'All') params.department = newFilters.department;
    setSearchParams(params, { replace: true });
  };

  const handleExportReport = () => {
    toast.info('Generating Gate Pass Executive Report...');
    window.print();
  };

  // Format Status Donut segments strictly from real database metrics
  const statusSegments = (data.statusDistribution && data.statusDistribution.length > 0)