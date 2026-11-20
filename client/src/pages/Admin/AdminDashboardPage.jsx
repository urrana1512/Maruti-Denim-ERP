import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { adminService } from '../../services/adminService';
import { toast } from 'sonner';
import { useAuth } from '../../context/AuthContext';
import { decryptText } from '../../utils/decryption';

import GreetingHeader from '../../components/common/GreetingHeader';
import ActivityHeatmapChart from '../../components/common/ActivityHeatmapChart';
import StatusDonutChart from '../../components/common/StatusDonutChart';
import KPICards from '../../components/dashboard/KPICards';

import {
  UserCheck,
  ShieldAlert,
  FileText,
  PackageCheck,
  Users,
  Activity,
  ArrowUpRight,
  RefreshCw,
  SlidersHorizontal,
  PlusCircle,
  Building2,
  CheckCircle2,
  XCircle,
  Clock
} from 'lucide-react';

const AdminDashboardPage = () => {
  const { user, selectedCompany } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchStats = async (isSilent = false) => {
    if (!isSilent) setLoading(true);
    try {
      const res = await adminService.getDashboardStats();
      if (res.success) {
        setData(res);
      }
    } catch (err) {
      if (!isSilent) toast.error('Failed to load company admin statistics.');
    } finally {
      if (!isSilent) setLoading(false);
    }
  };

  useEffect(() => {
    fetchStats(false);

    // Dynamic auto-refresh polling every 6 seconds for company admin console
    const intervalId = setInterval(() => {
      fetchStats(true);
    }, 6000);

    const handleFocus = () => fetchStats(true);
    window.addEventListener('focus', handleFocus);
    window.addEventListener('maruti-gatepass-updated', handleFocus);
    window.addEventListener('maruti-pull-refresh', handleFocus);

    return () => {
      clearInterval(intervalId);
      window.removeEventListener('focus', handleFocus);
      window.removeEventListener('maruti-gatepass-updated', handleFocus);
      window.removeEventListener('maruti-pull-refresh', handleFocus);
    };
  }, []);

  const stats = data?.stats || {};
  const recentActivities = data?.recentActivities || [];

  const handleExport = () => {
    toast.info('Generating Company Operational Summary Report...');
    window.print();
  };

  const summaryData = {
    totalGatePasses: stats.totalGatePasses || 0,
    pendingUserApprovals: stats.pendingUserApprovals || 0,
    returnablePending: stats.pendingGatePasses || 0,
    fullyReturnedClosed: stats.closedGatePasses || 0,
    totalUsers: stats.totalUsers || 0
  };

  const statusSegments = (data?.returnableBreakdown && data.returnableBreakdown.length > 0)
    ? data.returnableBreakdown.map(b => ({ label: b.name, count: b.value || 0, color: b.color }))
    : [
        { label: 'Pending Approval', count: stats.pendingGatePasses || 0, color: '#7C3AED' },
        { label: 'Approved & Active', count: stats.approvedGatePasses || 0, color: '#0EA5E9' },
        { label: 'Returnable Out', count: stats.activeReturnables || 0, color: '#F59E0B' },
        { label: 'Fully Closed', count: stats.closedGatePasses || 0, color: '#10B981' }
      ];

  const pendingUsersList = data?.pendingUsersList || [];

  return (
    <div className="pb-12 min-w-0 max-w-full space-y-6">
      {/* 1. Greeting Header Personalized to Company Admin */}
      <GreetingHeader
        userName={decryptText(user?.name)}
        roleTitle={`${decryptText(selectedCompany?.name || 'Company')} Administration Console`}
        onPrimaryAction={handleExport}
        actionLabel="Export Company Report"
      />

      {/* 2. Company Operational KPI Cards */}
      <KPICards summary={summaryData} loading={loading} role="admin" />

      {/* 3. Company Admin Operational Action Toolbar */}
      <div className="bg-white border border-[#EBEFF2] rounded-xl p-4 shadow-2xs flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <div className="p-2 bg-[#F6F8FA] border border-[#EBEFF2] rounded-lg text-[#111827]">
            <SlidersHorizontal size={18} />
          </div>
          <div>
            <h4 className="text-xs font-bold text-[#111827]">Company Governance Shortcuts</h4>
            <p className="text-[11px] text-[#6B7280]">Quick actions for company staff and gate pass operations</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            to="/admin/users?status=PENDING_APPROVAL"
            className="inline-flex items-center gap-1.5 bg-[#111827] hover:bg-[#1F2937] text-white text-xs font-bold px-3.5 py-2 rounded-lg transition-colors shadow-xs"
          >
            <UserCheck size={15} />
            <span>Review Staff Registrations ({stats.pendingUserApprovals || 0})</span>
          </Link>

          <Link
            to="/admin/gate-passes"
            className="inline-flex items-center gap-1.5 bg-[#F6F8FA] hover:bg-[#EBEFF2] text-[#111827] text-xs font-bold px-3 py-2 rounded-lg border border-[#EBEFF2] transition-colors"
          >
            <FileText size={15} />
            <span>Gate Pass Control</span>
          </Link>

          <Link
            to="/admin/roles"
            className="inline-flex items-center gap-1.5 bg-[#F6F8FA] hover:bg-[#EBEFF2] text-[#111827] text-xs font-bold px-3 py-2 rounded-lg border border-[#EBEFF2] transition-colors"
          >