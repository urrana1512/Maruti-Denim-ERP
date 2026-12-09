import React, { useState, useRef, useEffect } from 'react';
import { Menu, Bell, Search, LogOut, Shield, User, UserCheck, History, CheckCheck, Loader2, FileText, PackageCheck, AlertCircle } from 'lucide-react';
import { useLocation, Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import SidebarCollapseIcon from '../common/SidebarCollapseIcon';
import HeaderSearchBar from '../common/HeaderSearchBar';
import NotificationBadge from '../common/NotificationBadge';
import api from '../../services/api';

const Header = ({ setIsOpen, isCollapsed, setIsCollapsed, onUnreadCountChange }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout, isAdmin, isSuperAdmin, selectedCompany } = useAuth();
  
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [notifMenuOpen, setNotifMenuOpen] = useState(false);

  const [unreadCount, setUnreadCount] = useState(0);
  const [recentNotifications, setRecentNotifications] = useState([]);
  const [loadingNotifs, setLoadingNotifs] = useState(false);

  const profileDropdownRef = useRef(null);
  const notifDropdownRef = useRef(null);

  // Close dropdowns on outside click
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (profileDropdownRef.current && !profileDropdownRef.current.contains(event.target)) {
        setProfileMenuOpen(false);
      }
      if (notifDropdownRef.current && !notifDropdownRef.current.contains(event.target)) {
        setNotifMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Fetch unread count & recent notifications
  const fetchUnreadCount = async () => {
    try {
      const endpoint = isSuperAdmin ? '/superadmin/notifications/unread-count' : '/notifications/unread-count';
      const res = await api.get(endpoint);
      if (res.data?.success) {
        setUnreadCount(res.data.unreadCount || 0);
      }
    } catch (err) {
      console.error('Failed to fetch unread notification count:', err);
    }
  };

  const fetchRecentNotifications = async () => {
    try {
      setLoadingNotifs(true);
      const endpoint = isSuperAdmin ? '/superadmin/notifications?limit=6' : '/notifications?limit=6';
      const res = await api.get(endpoint);
      if (res.data?.success) {
        setRecentNotifications(res.data.data || []);
      }
    } catch (err) {
      console.error('Failed to fetch recent notifications:', err);
    } finally {
      setLoadingNotifs(false);
    }
  };

  useEffect(() => {
    fetchUnreadCount();
    // Poll unread count every 60 seconds safely
    const interval = setInterval(fetchUnreadCount, 60000);
    return () => clearInterval(interval);
  }, [isSuperAdmin]);

  useEffect(() => {
    onUnreadCountChange?.(unreadCount);
  }, [unreadCount, onUnreadCountChange]);

  const handleToggleNotifMenu = () => {
    if (!notifMenuOpen) {
      fetchRecentNotifications();
    }
    setNotifMenuOpen(!notifMenuOpen);
    setProfileMenuOpen(false);
  };

  const handleMarkAllRead = async () => {
    try {
      const endpoint = isSuperAdmin ? '/superadmin/notifications/read-all' : '/notifications/read-all';
      await api.patch(endpoint);
      setUnreadCount(0);
      setRecentNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    } catch (err) {
      console.error('Failed to mark all notifications as read:', err);
    }
  };

  const handleNotificationClick = async (notif) => {
    if (!notif.isRead) {
      try {
        const endpoint = isSuperAdmin ? `/superadmin/notifications/${notif._id}/read` : `/notifications/${notif._id}/read`;
        await api.patch(endpoint);
        setUnreadCount((c) => Math.max(0, c - 1));
      } catch (err) {
        console.error('Error marking notification read:', err);
      }
    }
    setNotifMenuOpen(false);
    const targetUrl = notif.actionUrl || (isSuperAdmin ? '/superadmin/notifications' : '/notifications');
    navigate(targetUrl);
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const getPageTitle = () => {
    const path = location.pathname;
    if (path.includes('/dashboard')) return 'Dashboard Overview';
    if (path.includes('/gate-pass/add')) return 'Create Gate Pass';
    if (path.includes('/gate-pass/manage')) return 'Manage Gate Passes';
    if (path.includes('/material-inward/manage')) return 'Manage Material Inward';
    if (path.includes('/material-inward')) return 'Material Inward';
    if (path.includes('/reports')) return 'Reports & MIS Analytics';
    if (path.includes('/master-data/items')) return 'Item Master Management';
    if (path.includes('/master-data/vendors')) return 'Vendor Master Management';
    if (path.includes('/notifications')) return 'Notifications Inbox';
    if (path.includes('/my-activity')) return 'My Activity History';
    if (path.includes('/admin/audit-logs')) return 'Company Audit Logs';
    if (path.includes('/profile')) return 'My Profile';
    return 'Dashboard Overview';
  };

  // Determine Audit page route and tooltip label based on role
  const getAuditConfig = () => {
    if (isSuperAdmin) {
      return { path: '/superadmin/audit-logs', label: 'Platform Audit Logs' };
    }
    if (isAdmin) {
      return { path: '/admin/audit-logs', label: 'Audit Logs' };
    }
    return { path: '/my-activity', label: 'My Activity' };
  };

  const auditConfig = getAuditConfig();
  const notificationsPath = isSuperAdmin ? '/superadmin/notifications' : '/notifications';

  return (
    <header className="hidden md:flex sticky top-0 z-30 h-16 md:h-20 flex-shrink-0 items-center justify-between border-b border-[#EBEFF2] bg-white/95 backdrop-blur-md px-3.5 sm:px-6 lg:px-8 shadow-2xs">
      {/* Left Title, Mobile Brand Logo & Desktop Sidebar Toggle */}
      <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
        {setIsCollapsed && (
          <button
            type="button"
            onClick={() => setIsCollapsed(!isCollapsed)}
            className="hidden md:flex p-2 text-[#6B7280] hover:text-[#111827] hover:bg-[#F6F8FA] rounded-lg transition-colors cursor-pointer"
            title={isCollapsed ? "Expand Sidebar" : "Collapse Sidebar"}
          >
            <SidebarCollapseIcon collapsed={isCollapsed} size={20} />
          </button>
        )}

        {/* Mobile Brand Badge */}
        <Link to="/dashboard" className="md:hidden shrink-0 flex items-center justify-center w-9 h-9 rounded-xl bg-[#F6F8FA] border border-[#EBEFF2] p-1">
          <img
            src={selectedCompany?.logoUrl || '/Maruti denim logo.png'}
            alt={selectedCompany?.name || 'Logo'}
            className="w-full h-full object-contain"
          />
        </Link>

        <div className="min-w-0">
          <h2 className="text-sm sm:text-lg font-bold text-[#111827] leading-tight truncate">
            {getPageTitle()}
          </h2>
          {selectedCompany && (
            <span className="text-[10px] sm:text-[11px] font-semibold text-[#6B7280] block truncate">
              {selectedCompany.name}
            </span>
          )}
        </div>
      </div>

      {/* Right Header Controls Cluster — Top-Right Round Profile */}
      <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
        {/* Global Dynamic Search Bar */}
        <HeaderSearchBar isSuperAdmin={isSuperAdmin} isAdmin={isAdmin} />

        {/* Audit / Activity Icon */}
        <Link
          to={auditConfig.path}
          aria-label={auditConfig.label}
          title={auditConfig.label}
          className="hidden sm:flex p-2 text-[#6B7280] hover:text-[#111827] hover:bg-[#F6F8FA] rounded-lg transition-colors cursor-pointer"
        >
          <History size={18} />
        </Link>
