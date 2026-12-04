import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  User,
  UserCheck,
  Settings,
  Lock,
  Bell,
  History,
  Shield,
  ArrowRightLeft,
  LogOut,
  X
} from 'lucide-react';
import NotificationBadge from './NotificationBadge';

/**
 * Mobile Profile Menu:
 * - On small screens (< sm): opens as a smooth upward bottom sheet so it never overflows.
 * - On sm..md screens: anchors cleanly as a compact popover below the top-right avatar.
 */
const MobileProfileMenu = ({
  isOpen,
  onClose,
  user,
  selectedCompany,
  isAdmin = false,
  isSuperAdmin = false,
  unreadCount = 0,
  onLogout
}) => {
  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const profileBase = isSuperAdmin
    ? '/superadmin/profile'
    : isAdmin && window.location.pathname.startsWith('/admin')
      ? '/admin/profile'
      : '/profile';

  const notificationsPath = isSuperAdmin
    ? '/superadmin/notifications'
    : isAdmin && window.location.pathname.startsWith('/admin')
      ? '/admin/notifications'
      : '/notifications';

  const activityPath = isSuperAdmin
    ? '/superadmin/audit-logs'
    : isAdmin
      ? '/admin/audit-logs'
      : '/my-activity';

  const passwordPath = isSuperAdmin ? '/superadmin/settings' : `${profileBase}?tab=security`;
  const settingsPath = `${profileBase}?tab=preferences`;

  const displayName = user?.name || (isSuperAdmin ? 'Platform Super Admin' : 'User');
  const displaySub = user?.email || user?.phone || (isSuperAdmin ? 'superadmin@marutidenim.com' : '');
  const roleLabel = isSuperAdmin
    ? 'Root Super Admin'
    : (user?.roleName || user?.role?.name || user?.department || 'Employee');

  const menuLinks = (
    <div className="py-1.5 divide-y divide-[var(--border-default)]">
      <div className="py-1 space-y-0.5">
        <Link
          to={profileBase}
          onClick={onClose}
          className="flex items-center gap-3 px-4 py-2.5 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-canvas)] rounded-lg transition-colors"
        >
          <UserCheck size={16} className="text-[var(--text-secondary)] shrink-0" />
          <span>My Profile</span>
        </Link>

        <Link
          to={settingsPath}
          onClick={onClose}
          className="flex items-center gap-3 px-4 py-2.5 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-canvas)] rounded-lg transition-colors"
        >
          <Settings size={16} className="text-[var(--text-secondary)] shrink-0" />
          <span>Account Settings</span>
        </Link>

        <Link
          to={passwordPath}
          onClick={onClose}
          className="flex items-center gap-3 px-4 py-2.5 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-canvas)] rounded-lg transition-colors"
        >
          <Lock size={16} className="text-[var(--text-secondary)] shrink-0" />
          <span>Change Password</span>
        </Link>

        <Link
          to={notificationsPath}
          onClick={onClose}
          className="flex items-center justify-between px-4 py-2.5 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-canvas)] rounded-lg transition-colors"
        >
          <span className="flex items-center gap-3">
            <Bell size={16} className="text-[var(--text-secondary)] shrink-0" />
            <span>Notifications</span>
          </span>
          <NotificationBadge count={unreadCount} className="ring-0" />
        </Link>

        <Link
          to={activityPath}
          onClick={onClose}
          className="flex items-center gap-3 px-4 py-2.5 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-canvas)] rounded-lg transition-colors"
        >
          <History size={16} className="text-[var(--text-secondary)] shrink-0" />
          <span>{isAdmin || isSuperAdmin ? 'Audit Logs' : 'My Activity'}</span>
        </Link>
      </div>

      {isAdmin && !isSuperAdmin && (
        <div className="py-1">
          {window.location.pathname.startsWith('/admin') ? (
            <Link