import React, { useState, useRef, useEffect, useMemo } from 'react';
import { Outlet, NavLink, useNavigate, useSearchParams, useLocation, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import SidebarCollapseIcon from '../common/SidebarCollapseIcon';
import HeaderSearchBar from '../common/HeaderSearchBar';
import MobileHeader from '../common/MobileHeader';
import MobileBottomNavigation from '../common/MobileBottomNavigation';
import NotificationBadge from '../common/NotificationBadge';
import PageTransitionWrapper from '../common/PageTransitionWrapper';
import PullToRefreshWrapper from '../common/PullToRefreshWrapper';
import { getSuperAdminNavigation, resolvePageMeta } from '../../config/navigationConfig';
import api from '../../services/api';
import {
  LogOut,
  X,
  Shield,
  Filter,
  Globe,
  UserCheck,
  User,
  ChevronRight,
  Bell,
  History,
  CheckCheck,
  Loader2
} from 'lucide-react';

const SuperAdminLayout = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [notifMenuOpen, setNotifMenuOpen] = useState(false);

  const [unreadCount, setUnreadCount] = useState(0);
  const [recentNotifications, setRecentNotifications] = useState([]);
  const [loadingNotifs, setLoadingNotifs] = useState(false);

  const dropdownRef = useRef(null);
  const notifDropdownRef = useRef(null);
  const { superAdmin, superAdminLogout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setProfileMenuOpen(false);
      }
      if (notifDropdownRef.current && !notifDropdownRef.current.contains(event.target)) {
        setNotifMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const currentCompany = searchParams.get('companyCode') || 'ALL';

  const fetchUnreadCount = async () => {
    try {
      const res = await api.get('/superadmin/notifications/unread-count');
      if (res.data?.success) {
        setUnreadCount(res.data.unreadCount || 0);
      }
    } catch (err) {
      console.error('Error fetching superadmin unread notification count:', err);
    }
  };

  const fetchRecentNotifications = async () => {
    try {
      setLoadingNotifs(true);
      const res = await api.get('/superadmin/notifications?limit=6');
      if (res.data?.success) {
        setRecentNotifications(res.data.data || []);
      }
    } catch (err) {
      console.error('Error fetching superadmin recent notifications:', err);
    } finally {
      setLoadingNotifs(false);
    }
  };

  useEffect(() => {
    fetchUnreadCount();
    const interval = setInterval(fetchUnreadCount, 60000);
    return () => clearInterval(interval);
  }, []);

  const handleCompanyChange = (e) => {
    const code = e.target.value;
    const newParams = new URLSearchParams(searchParams);
    if (code === 'ALL') {
      newParams.delete('companyCode');
    } else {
      newParams.set('companyCode', code);
    }
    setSearchParams(newParams);
  };

  const handleLogout = () => {
    superAdminLogout();
    navigate('/superadmin/login');
  };

  const handleToggleNotifMenu = () => {
    if (!notifMenuOpen) {
      fetchRecentNotifications();
    }
    setNotifMenuOpen(!notifMenuOpen);
    setProfileMenuOpen(false);
  };

  const handleMarkAllRead = async () => {
    try {
      await api.patch('/superadmin/notifications/read-all');
      setUnreadCount(0);
      setRecentNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    } catch (err) {
      console.error('Error marking superadmin notifications read:', err);
    }
  };

  const handleNotificationClick = async (notif) => {
    if (!notif.isRead) {
      try {
        await api.patch(`/superadmin/notifications/${notif._id}/read`);
        setUnreadCount((c) => Math.max(0, c - 1));
      } catch (err) {
        console.error('Error marking notification read:', err);
      }
    }
    setNotifMenuOpen(false);
    navigate(notif.actionUrl || '/superadmin/notifications');
  };

  const saNav = useMemo(() => getSuperAdminNavigation(currentCompany), [currentCompany]);
  const navItems = saNav.sidebarItems;
  const pageMeta = useMemo(
    () => resolvePageMeta(location.pathname, saNav.all, 'Platform Dashboard Overview'),
    [location.pathname, saNav.all]
  );

  const mobileCompanySelector = (
    <div className="flex items-center gap-1 bg-[var(--bg-muted,#F6F8FA)] border border-[var(--border-subtle,#EBEFF2)] rounded-lg px-2 py-1">
      <Filter size={11} className="text-[var(--text-muted,#6B7280)] shrink-0" />
      <select
        value={currentCompany}
        onChange={handleCompanyChange}
        aria-label="Filter by Company"
        className="bg-transparent text-[11px] font-bold text-[var(--text-primary,#111827)] focus:outline-none cursor-pointer max-w-[115px] truncate"
      >
        <option value="ALL">All Companies</option>
        <option value="maruti_nandan">Maruti Nandan</option>
        <option value="shri_ram">Shri Ram Cot</option>
        <option value="balaji_polycot">Balaji Polycot</option>
      </select>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F6F8FA] flex max-w-full overflow-x-hidden text-[#111827]">
      {/* Super Admin Desktop Sidebar */}
      <aside
        className={`hidden md:flex fixed inset-y-0 left-0 z-50 ${
          isCollapsed ? 'md:w-20' : 'md:w-64'
        } w-64 bg-white border-r border-[#EBEFF2] text-[#111827] flex-col justify-between transition-all duration-300 ease-in-out md:translate-x-0`}
      >
        <div>
          {/* Top Brand Banner */}
          <div className="flex h-20 items-center justify-between px-3.5 bg-white border-b border-[#EBEFF2]">
            <div className="flex items-center gap-3 py-1 overflow-hidden">
              <div className="p-2 bg-[#111827] text-white rounded-lg shadow-xs shrink-0">
                <Globe size={20} />
              </div>
              {!isCollapsed && (
                <div className="truncate">
                  <span className="text-xs font-bold text-[#111827] block tracking-wide uppercase">
                    Platform Console
                  </span>
                  <span className="text-[10px] text-[#6B7280] block font-semibold uppercase">
                    Super Administrator
                  </span>
                </div>
              )}
            </div>

            {/* Mobile close button */}
            <button className="md:hidden text-[#6B7280] hover:text-[#111827]" onClick={() => setSidebarOpen(false)}>
              <X size={20} />
            </button>
          </div>

          {/* Navigation Items */}
          <div className="py-5 px-3 space-y-6">
            <div>
              {!isCollapsed && (
                <div className="px-3 mb-2 text-[11px] font-semibold text-[#6B7280] uppercase tracking-wider flex items-center gap-1.5">
                  <Shield size={12} className="text-[#111827]" /> Menu
                </div>
              )}
              <nav className="space-y-1">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  const targetPath = currentCompany !== 'ALL' ? `${item.path}?companyCode=${currentCompany}` : item.path;

                  return (
                    <NavLink
                      key={item.path}
                      to={targetPath}
                      title={isCollapsed ? item.label : undefined}
                      onClick={() => setSidebarOpen(false)}
                      className={({ isActive }) =>
                        `flex items-center ${isCollapsed ? 'justify-center px-2' : 'px-3'} py-2.5 text-xs font-medium rounded-lg transition-all ${
                          isActive
                            ? 'bg-[#F3F4F6] text-[#111827] font-bold shadow-2xs'
                            : 'text-[#6B7280] hover:bg-[#F6F8FA] hover:text-[#111827]'
                        }`
                      }
                    >
                      <Icon className={`${isCollapsed ? 'm-0' : 'mr-3'} h-4 w-4 flex-shrink-0`} />
                      {!isCollapsed && <span>{item.label}</span>}
                    </NavLink>
                  );
                })}
              </nav>
            </div>
          </div>
        </div>

        {/* Bottom Anchored Profile & Logout */}
        <div className="p-3 border-t border-[#EBEFF2] bg-[#FAFCFE]">
          <div className="bg-white border border-[#EBEFF2] rounded-xl overflow-hidden shadow-2xs flex flex-col">
            <NavLink
              to={currentCompany !== 'ALL' ? `/superadmin/profile?companyCode=${currentCompany}` : '/superadmin/profile'}
              title={isCollapsed ? "Profile & Security" : undefined}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `flex items-center ${isCollapsed ? 'justify-center p-2.5' : 'gap-2.5 p-2.5'} transition-colors ${
                  isActive ? 'bg-[#F3F4F6]' : 'hover:bg-[#F9FAFB]'
                }`
              }
            >
              {superAdmin?.avatarUrl ? (
                <img
                  src={superAdmin.avatarUrl}
                  alt={superAdmin?.name || 'Super Admin'}
                  className="w-9 h-9 rounded-full object-cover shrink-0 border border-[#EBEFF2]"
                />
              ) : (
                <div className="w-9 h-9 rounded-full bg-[#111827] text-white font-bold text-xs flex items-center justify-center shrink-0 shadow-2xs">
                  {superAdmin?.name ? superAdmin.name.charAt(0).toUpperCase() : <User size={14} />}
                </div>
              )}

              {!isCollapsed && (
                <>
                  <div className="truncate text-left min-w-0 flex-1">
                    <div className="text-xs font-bold text-[#111827] truncate leading-tight">
                      {superAdmin?.name || 'Super Admin'}
                    </div>
                    <div className="text-[10px] font-medium text-[#6B7280] truncate mt-0.5">
                      Root Super Admin
                    </div>
                  </div>
                  <ChevronRight size={16} className="text-[#9CA3AF] shrink-0" />
                </>
              )}
            </NavLink>

            <button
              type="button"
              onClick={handleLogout}
              title={isCollapsed ? "Sign Out" : undefined}
              className={`w-full flex items-center ${
                isCollapsed ? 'justify-center py-2' : 'justify-center gap-2 py-2 px-3'
              } text-xs font-semibold text-[#EF4444] hover:bg-[#FEE2E2]/60 border-t border-[#EBEFF2] transition-colors cursor-pointer`}
            >
              <LogOut size={14} />
              {!isCollapsed && <span>Sign Out</span>}
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className={`flex flex-1 flex-col ${isCollapsed ? 'md:pl-20' : 'md:pl-64'} transition-all duration-300 min-w-0 max-w-full`}>
        {/* Desktop Top Header */}
        <header className="hidden md:flex sticky top-0 z-30 h-16 md:h-20 flex-shrink-0 items-center justify-between border-b border-[#EBEFF2] bg-white/95 backdrop-blur-md px-3.5 sm:px-6 lg:px-8 shadow-2xs gap-2">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setIsCollapsed(!isCollapsed)}
              className="hidden md:flex p-2 text-[#6B7280] hover:text-[#111827] hover:bg-[#F6F8FA] rounded-lg transition-colors cursor-pointer"
              title={isCollapsed ? "Expand Sidebar" : "Collapse Sidebar"}
            >
              <SidebarCollapseIcon collapsed={isCollapsed} size={20} />
            </button>

            <Link to="/superadmin/dashboard" className="md:hidden shrink-0 flex items-center justify-center w-9 h-9 rounded-xl bg-[#111827] text-white shadow-xs">
              <Globe size={18} />
            </Link>

            <div className="min-w-0">
              <h2 className="text-sm sm:text-lg font-bold text-[#111827] leading-tight truncate">
                {pageMeta.pageTitle}
              </h2>
              <span className="text-[10px] sm:text-[11px] font-semibold text-[#6B7280] block truncate">
                Maruti Denim Group Central Control
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
            {/* Global Dynamic Search Bar */}
            <HeaderSearchBar isSuperAdmin={true} />

            {/* Global Company Filter Dropdown */}
            <div className="flex items-center gap-1.5 sm:gap-2 bg-[#F6F8FA] border border-[#EBEFF2] rounded-lg px-2 sm:px-3 py-1.5 shadow-2xs">
              <Filter size={13} className="text-[#6B7280] shrink-0" />
              <span className="text-xs font-semibold text-[#6B7280] hidden sm:inline-block">Company:</span>
              <select
                value={currentCompany}
                onChange={handleCompanyChange}
                className="bg-transparent text-[11px] sm:text-xs font-bold text-[#111827] focus:outline-none cursor-pointer pr-1 max-w-[95px] sm:max-w-none truncate"
              >
                <option value="ALL">All Companies</option>
                <option value="maruti_nandan">Maruti Nandan Denim</option>
                <option value="shri_ram">Shri Ram Cot Fab</option>
                <option value="balaji_polycot">Balaji Polycot</option>
              </select>
            </div>

            {/* Audit Logs Direct Header Icon */}
            <Link
              to="/superadmin/audit-logs"
              aria-label="Platform Audit Logs"
              title="Platform Audit Logs"
              className="hidden sm:flex p-2 text-[#6B7280] hover:text-[#111827] hover:bg-[#F6F8FA] rounded-lg transition-colors cursor-pointer"
            >
              <History size={18} />
            </Link>

            {/* Notification Bell Icon & Dropdown */}
            <div className="relative" ref={notifDropdownRef}>
              <button
                type="button"
                onClick={handleToggleNotifMenu}
                aria-label={`Notifications (${unreadCount} unread)`}
                title="Platform Notifications"
                className="relative p-2 text-[#6B7280] hover:text-[#111827] hover:bg-[#F6F8FA] rounded-full sm:rounded-lg transition-colors cursor-pointer"
              >
                <Bell size={18} />
                {unreadCount > 0 && (
                  <NotificationBadge
                    count={unreadCount}
                    className="absolute top-1 right-1 ring-2 ring-white"
                  />
                )}
              </button>
