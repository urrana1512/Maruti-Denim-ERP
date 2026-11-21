import React, { useState, useEffect } from 'react';
import { useOutletContext, useNavigate, Link } from 'react-router-dom';
import { toast } from 'sonner';
import { useAuth } from '../../context/AuthContext';
import { superAdminService } from '../../services/superAdminService';

import GreetingHeader from '../../components/common/GreetingHeader';
import {
  Building2,
  Users,
  FileText,
  Clock,
  PackageCheck,
  CheckCircle2,
  ArrowDownLeft,
  AlertCircle,
  Filter,
  Calendar,
  Activity,
  ArrowUpRight,
  RefreshCw,
  Globe,
  AlertTriangle,
  Server,
  Layers,
  Database,
  Search,
  Eye,
  X,
  ChevronLeft,
  ChevronRight,
  TrendingUp,
  ShieldAlert,
  Info,
  Check
} from 'lucide-react';

const SuperAdminDashboardPage = () => {
  const { superAdmin } = useAuth();
  const { currentCompany: contextCompany } = useOutletContext() || {};
  const navigate = useNavigate();

  // Filters State
  const [companyFilter, setCompanyFilter] = useState(contextCompany || 'ALL');
  const [timeframe, setTimeframe] = useState('30d');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  // Main Dashboard Data State
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState(null);

  // Search & Pagination States for Recent Tables
  const [gpSearch, setGpSearch] = useState('');
  const [gpStatusFilter, setGpStatusFilter] = useState('ALL');
  const [gpPage, setGpPage] = useState(1);

  const [inwardSearch, setInwardSearch] = useState('');
  const [inwardStatusFilter, setInwardStatusFilter] = useState('ALL');
  const [inwardPage, setInwardPage] = useState(1);

  // Modals for Read-Only Inspection
  const [selectedGatePass, setSelectedGatePass] = useState(null);
  const [selectedInward, setSelectedInward] = useState(null);

  // Sync context company with state if changed from top layout header
  useEffect(() => {
    if (contextCompany && contextCompany !== companyFilter) {
      setCompanyFilter(contextCompany);
    }
  }, [contextCompany]);

  const fetchDashboardStats = async () => {
    setLoading(true);
    try {
      const res = await superAdminService.getDashboardStats(
        companyFilter,
        timeframe,
        timeframe === 'custom' ? startDate : undefined,
        timeframe === 'custom' ? endDate : undefined
      );
      if (res.success) {
        setData(res);
      }
    } catch (err) {
      console.error('Failed to load Super Admin stats:', err);
      toast.error('Unable to fetch live platform metrics from company databases.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardStats();
  }, [companyFilter, timeframe, startDate, endDate]);

  useEffect(() => {
    const handlePullRefresh = () => {
      fetchDashboardStats();
    };
    window.addEventListener('maruti-pull-refresh', handlePullRefresh);
    return () => window.removeEventListener('maruti-pull-refresh', handlePullRefresh);
  });

  const stats = data?.stats || {};
  const companies = data?.companies || [];
  const trends = data?.trends || [];
  const statusDistribution = data?.statusDistribution || [];
  const inwardOverview = data?.inwardOverview || {};
  const recentGPs = data?.recentGatePasses || [];
  const recentInwards = data?.recentInwardEntries || [];
  const recentLogs = data?.recentActivities || [];
  const alerts = data?.alerts || [];

  const handleExport = () => {
    toast.info('Generating Super Admin Consolidated Governance Report...');
    window.print();
  };

  // Helper formatting dates
  const formatDateStr = (dateStr) => {
    if (!dateStr) return '-';
    try {
      return new Date(dateStr).toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric'
      });
    } catch (e) {
      return dateStr;
    }
  };

  // Filtered recent gate passes
  const filteredGatePasses = recentGPs.filter((gp) => {
    const matchesSearch =
      !gpSearch ||
      gp.gatePassNumber?.toLowerCase().includes(gpSearch.toLowerCase()) ||
      gp.companyName?.toLowerCase().includes(gpSearch.toLowerCase()) ||
      gp.partyName?.toLowerCase().includes(gpSearch.toLowerCase()) ||
      gp.createdBy?.toLowerCase().includes(gpSearch.toLowerCase());

    const matchesStatus =
      gpStatusFilter === 'ALL' ||
      gp.status?.toUpperCase() === gpStatusFilter.toUpperCase() ||
      gp.returnStatus?.toUpperCase() === gpStatusFilter.toUpperCase();

    return matchesSearch && matchesStatus;
  });

  const paginatedGPs = filteredGatePasses.slice((gpPage - 1) * 5, gpPage * 5);
  const gpTotalPages = Math.ceil(filteredGatePasses.length / 5) || 1;

  // Filtered recent inward entries
  const filteredInwards = recentInwards.filter((mi) => {
    const matchesSearch =
      !inwardSearch ||
      mi.inwardNumber?.toLowerCase().includes(inwardSearch.toLowerCase()) ||
      mi.gatePassNumber?.toLowerCase().includes(inwardSearch.toLowerCase()) ||
      mi.supplierName?.toLowerCase().includes(inwardSearch.toLowerCase()) ||
      mi.challanNo?.toLowerCase().includes(inwardSearch.toLowerCase());

    const matchesStatus =
      inwardStatusFilter === 'ALL' || mi.status?.toUpperCase() === inwardStatusFilter.toUpperCase();

    return matchesSearch && matchesStatus;
  });

  const paginatedInwards = filteredInwards.slice((inwardPage - 1) * 5, inwardPage * 5);
  const inwardTotalPages = Math.ceil(filteredInwards.length / 5) || 1;

  // Status Badge Helper
  const getStatusBadge = (statusStr) => {
    const s = String(statusStr || 'ACTIVE').toUpperCase();
    if (s === 'ACTIVE' || s === 'OPEN') {
      return <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 text-blue-700 border border-blue-200">Active</span>;
    }
    if (s === 'PARTIALLY_RETURNED') {
      return <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200">Partial Return</span>;
    }
    if (s === 'CLOSED' || s === 'FULLY_RETURNED' || s === 'COMPLETED') {
      return <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">Closed</span>;
    }
    return <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700">{s}</span>;
  };

  // Max value for trend SVG chart calculation
  const maxTrendVal = Math.max(...trends.map((t) => t.total || 0), 5);

  return (
    <div className="pb-16 min-w-0 max-w-full space-y-6 text-[#111827]">
      {/* 1. Page Greeting Header */}
      <GreetingHeader
        userName={superAdmin?.name}
        roleTitle="Root Super Administrator • Central Monitoring Console"
        onPrimaryAction={handleExport}
        actionLabel="Export Governance Report"
      />

      {/* 2. Global Filters Bar (Company & Date Range) */}
      <div className="bg-white border border-[#EBEFF2] rounded-2xl p-4 sm:p-5 shadow-2xs space-y-3">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <div className="p-2 bg-[#111827] text-white rounded-xl shadow-xs">
              <Filter size={18} />
            </div>
            <div>
              <h3 className="text-sm font-bold text-[#111827]">Global Filter & Monitoring Scope</h3>
              <p className="text-xs text-[#6B7280]">Consolidated telemetry across Maruti Denim, Shri Ram, and Balaji Polycot</p>
            </div>
          </div>

          <button
            onClick={fetchDashboardStats}
            disabled={loading}
            className="self-start md:self-auto px-3.5 py-2 bg-[#F6F8FA] hover:bg-[#EBEFF2] border border-[#EBEFF2] rounded-xl text-xs font-bold text-[#111827] transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
            <span>Refresh Telemetry</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-2 border-t border-[#EBEFF2]">
          {/* Company Filter Dropdown */}
          <div>
            <label className="block text-[10px] font-bold uppercase text-[#6B7280] mb-1">Target Company</label>
            <div className="relative">
              <Building2 size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#9CA3AF]" />
              <select
                value={companyFilter}
                onChange={(e) => setCompanyFilter(e.target.value)}
                className="w-full pl-9 pr-3 py-2 bg-[#F6F8FA] border border-[#EBEFF2] rounded-xl text-xs font-bold text-[#111827] focus:outline-none focus:border-[#111827] transition-all cursor-pointer"
              >
                <option value="ALL">All Companies (Consolidated)</option>
                <option value="maruti_nandan">Maruti Nandan Denim PVT. LTD.</option>
                <option value="shri_ram">Shri Ram Cot Fab</option>
                <option value="balaji_polycot">Balaji Polycot</option>
              </select>
            </div>
          </div>

          {/* Timeframe Filter Dropdown */}
          <div>
            <label className="block text-[10px] font-bold uppercase text-[#6B7280] mb-1">Reporting Period</label>
            <div className="relative">
              <Calendar size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#9CA3AF]" />
              <select
                value={timeframe}
                onChange={(e) => setTimeframe(e.target.value)}
                className="w-full pl-9 pr-3 py-2 bg-[#F6F8FA] border border-[#EBEFF2] rounded-xl text-xs font-bold text-[#111827] focus:outline-none focus:border-[#111827] transition-all cursor-pointer"
              >
                <option value="today">Today</option>
                <option value="7d">Last 7 Days</option>
                <option value="30d">Last 30 Days</option>
                <option value="this_month">This Month</option>
                <option value="prev_month">Previous Month</option>
                <option value="custom">Custom Date Range</option>
              </select>
            </div>
          </div>

          {/* Custom Date Inputs (If Custom Selected) */}
          {timeframe === 'custom' && (
            <>
              <div>
                <label className="block text-[10px] font-bold uppercase text-[#6B7280] mb-1">Start Date</label>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-full px-3 py-2 bg-[#F6F8FA] border border-[#EBEFF2] rounded-xl text-xs font-semibold text-[#111827] focus:outline-none focus:border-[#111827]"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase text-[#6B7280] mb-1">End Date</label>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="w-full px-3 py-2 bg-[#F6F8FA] border border-[#EBEFF2] rounded-xl text-xs font-semibold text-[#111827] focus:outline-none focus:border-[#111827]"
                />
              </div>
            </>
          )}
        </div>
      </div>

      {/* 3. 8 KPI Summary Cards Section */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Total Companies */}
        <div className="bg-white border border-[#EBEFF2] border-l-4 border-l-sky-600 rounded-2xl p-4 sm:p-5 shadow-2xs hover:shadow-md transition-all flex flex-col justify-between">
          <div className="flex items-start justify-between">
            <div>
              <span className="text-xs font-bold text-[#111827]">Total Companies</span>
              <p className="text-[11px] font-medium text-[#6B7280] mt-0.5">Registered Group Tenants</p>
            </div>
            <div className="p-2.5 rounded-xl bg-sky-50 text-sky-700 shrink-0">
              <Building2 size={20} />
            </div>
          </div>
          <div className="mt-4 pt-2 border-t border-[#EBEFF2] flex items-baseline justify-between">
            <span className="text-2xl sm:text-3xl font-black text-[#111827] tracking-tight">{stats.totalCompanies || 3}</span>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">100% Online</span>
          </div>
        </div>

        {/* Card 2: Total Employees */}
        <div className="bg-white border border-[#EBEFF2] border-l-4 border-l-indigo-600 rounded-2xl p-4 sm:p-5 shadow-2xs hover:shadow-md transition-all flex flex-col justify-between">
          <div className="flex items-start justify-between">
            <div>
              <span className="text-xs font-bold text-[#111827]">Total Employees</span>
              <p className="text-[11px] font-medium text-[#6B7280] mt-0.5">Users in Selected Scope</p>
            </div>
            <div className="p-2.5 rounded-xl bg-indigo-50 text-indigo-700 shrink-0">
              <Users size={20} />
            </div>
          </div>
          <div className="mt-4 pt-2 border-t border-[#EBEFF2] flex items-baseline justify-between">
            <span className="text-2xl sm:text-3xl font-black text-[#111827] tracking-tight">{stats.totalUsers || 0}</span>
            <span className="text-[10px] font-semibold text-[#6B7280]">Group Staff</span>
          </div>
        </div>

        {/* Card 3: Total Gate Passes */}
        <div className="bg-white border border-[#EBEFF2] border-l-4 border-l-purple-600 rounded-2xl p-4 sm:p-5 shadow-2xs hover:shadow-md transition-all flex flex-col justify-between">
          <div className="flex items-start justify-between">
            <div>
              <span className="text-xs font-bold text-[#111827]">Gate Passes Created</span>
              <p className="text-[11px] font-medium text-[#6B7280] mt-0.5">Within Selected Period</p>
            </div>
            <div className="p-2.5 rounded-xl bg-purple-50 text-purple-700 shrink-0">
              <FileText size={20} />
            </div>
          </div>
          <div className="mt-4 pt-2 border-t border-[#EBEFF2] flex items-baseline justify-between">
            <span className="text-2xl sm:text-3xl font-black text-[#111827] tracking-tight">{stats.totalGatePassesInPeriod || 0}</span>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-purple-50 text-purple-700">In Selected Range</span>
          </div>
        </div>

        {/* Card 4: Active Gate Passes */}
        <div className="bg-white border border-[#EBEFF2] border-l-4 border-l-blue-600 rounded-2xl p-4 sm:p-5 shadow-2xs hover:shadow-md transition-all flex flex-col justify-between">
          <div className="flex items-start justify-between">
            <div>
              <span className="text-xs font-bold text-[#111827]">Active Gate Passes</span>
              <p className="text-[11px] font-medium text-[#6B7280] mt-0.5">Currently Open & Active</p>
            </div>
            <div className="p-2.5 rounded-xl bg-blue-50 text-blue-700 shrink-0">
              <Clock size={20} />
            </div>
          </div>
          <div className="mt-4 pt-2 border-t border-[#EBEFF2] flex items-baseline justify-between">
            <span className="text-2xl sm:text-3xl font-black text-[#111827] tracking-tight">{stats.activeGatePasses || 0}</span>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-50 text-blue-700">Active Field Passes</span>
          </div>
        </div>

        {/* Card 5: Partially Returned */}
        <div className="bg-white border border-[#EBEFF2] border-l-4 border-l-amber-500 rounded-2xl p-4 sm:p-5 shadow-2xs hover:shadow-md transition-all flex flex-col justify-between">
          <div className="flex items-start justify-between">
            <div>
              <span className="text-xs font-bold text-[#111827]">Partially Returned</span>
              <p className="text-[11px] font-medium text-[#6B7280] mt-0.5">Partial Inward Fulfilled</p>
            </div>
            <div className="p-2.5 rounded-xl bg-amber-50 text-amber-700 shrink-0">
              <PackageCheck size={20} />
            </div>
          </div>
          <div className="mt-4 pt-2 border-t border-[#EBEFF2] flex items-baseline justify-between">
            <span className="text-2xl sm:text-3xl font-black text-[#111827] tracking-tight">{stats.partiallyReturned || 0}</span>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-50 text-amber-700">In Progress</span>
          </div>
        </div>
