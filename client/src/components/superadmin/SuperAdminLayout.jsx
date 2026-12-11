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