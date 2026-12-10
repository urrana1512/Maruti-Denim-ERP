import React, { useState, useRef, useEffect, useMemo } from 'react';
import { Outlet, NavLink, useNavigate, useLocation, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import SidebarCollapseIcon from '../common/SidebarCollapseIcon';
import HeaderSearchBar from '../common/HeaderSearchBar';
import MobileHeader from '../common/MobileHeader';
import MobileBottomNavigation from '../common/MobileBottomNavigation';
import NotificationBadge from '../common/NotificationBadge';
import PageTransitionWrapper from '../common/PageTransitionWrapper';
import PullToRefreshWrapper from '../common/PullToRefreshWrapper';
import { getAdminNavigation, resolvePageMeta } from '../../config/navigationConfig';
import api from '../../services/api';
import {
  LogOut,
  X,
  UserCheck,
  Shield,
  Bell,
  User,
  ChevronRight,
  CheckCheck,
  Loader2,
  History
} from 'lucide-react';

const AdminLayout = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [notifMenuOpen, setNotifMenuOpen] = useState(false);

  const [unreadCount, setUnreadCount] = useState(0);
  const [recentNotifications, setRecentNotifications] = useState([]);
  const [loadingNotifs, setLoadingNotifs] = useState(false);

  const dropdownRef = useRef(null);
  const notifDropdownRef = useRef(null);
  const { user, logout, selectedCompany } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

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

  const fetchUnreadCount = async () => {
    try {
      const res = await api.get('/notifications/unread-count');
      if (res.data?.success) {
        setUnreadCount(res.data.unreadCount || 0);
      }
    } catch (err) {
      console.error('Error fetching admin unread notification count:', err);
    }
  };

  const fetchRecentNotifications = async () => {
    try {
      setLoadingNotifs(true);
      const res = await api.get('/notifications?limit=6');
      if (res.data?.success) {
        setRecentNotifications(res.data.data || []);
      }
    } catch (err) {
      console.error('Error fetching admin recent notifications:', err);
    } finally {
      setLoadingNotifs(false);
    }
  };

  useEffect(() => {
    fetchUnreadCount();
    const interval = setInterval(fetchUnreadCount, 60000);
    return () => clearInterval(interval);
  }, []);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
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
      await api.patch('/notifications/read-all');
      setUnreadCount(0);
      setRecentNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    } catch (err) {
      console.error('Error marking admin notifications read:', err);
    }
  };

  const handleNotificationClick = async (notif) => {
    if (!notif.isRead) {
      try {
        await api.patch(`/notifications/${notif._id}/read`);
        setUnreadCount((c) => Math.max(0, c - 1));
      } catch (err) {
        console.error('Error marking notification read:', err);
      }
    }
    setNotifMenuOpen(false);
    navigate(notif.actionUrl || '/admin/notifications');
  };

  const adminNav = useMemo(() => getAdminNavigation(), []);
  const navItems = adminNav.sidebarItems;
  const pageMeta = useMemo(
    () => resolvePageMeta(location.pathname, adminNav.all, 'Admin Dashboard'),
    [location.pathname, adminNav.all]
  );

  return (
    <div className="min-h-screen bg-[#F6F8FA] flex max-w-full overflow-x-hidden text-[#111827]">
      {/* Admin Desktop Sidebar */}
      <aside
        className={`hidden md:flex fixed inset-y-0 left-0 z-50 ${
          isCollapsed ? 'md:w-20' : 'md:w-64'
        } w-64 bg-white border-r border-[#EBEFF2] text-[#111827] flex-col justify-between transition-all duration-300 ease-in-out md:translate-x-0`}
      >
        <div>
          {/* Top Brand Banner */}
          <div className="flex h-20 items-center justify-between px-3.5 bg-white border-b border-[#EBEFF2]">
            <div className="flex items-center gap-3 py-1 overflow-hidden">
              <img
                src={selectedCompany?.logoUrl || '/Maruti denim logo.png'}
                alt={selectedCompany?.name || 'Company Logo'}
                className="h-10 max-h-10 w-auto object-contain shrink-0"
              />
              {!isCollapsed && (
                <div className="truncate">
                  <span className="text-xs font-bold text-[#111827] block truncate">
                    {selectedCompany?.name || 'Maruti Denim'}
                  </span>
                  <span className="text-[10px] text-[#6B7280] block font-medium">Company Admin Console</span>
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