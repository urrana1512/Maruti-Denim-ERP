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
              to="/dashboard"
              onClick={onClose}
              className="flex items-center gap-3 px-4 py-2.5 text-xs font-semibold text-[#0EA5E9] hover:bg-[#F0F9FF] rounded-lg transition-colors"
            >
              <ArrowRightLeft size={16} className="shrink-0" />
              <span>Operations View</span>
            </Link>
          ) : (
            <Link
              to="/admin/dashboard"
              onClick={onClose}
              className="flex items-center gap-3 px-4 py-2.5 text-xs font-semibold text-[#7C3AED] hover:bg-[#ECEAFE]/50 rounded-lg transition-colors"
            >
              <Shield size={16} className="shrink-0" />
              <span>Admin Panel</span>
            </Link>
          )}
        </div>
      )}

      <div className="pt-1">
        <button
          type="button"
          onClick={() => {
            onClose();
            onLogout();
          }}
          className="w-full flex items-center gap-3 px-4 py-2.5 text-xs font-semibold text-[#EF4444] hover:bg-[#FEE2E2]/50 rounded-lg transition-colors cursor-pointer text-left"
        >
          <LogOut size={16} className="shrink-0" />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Small Mobile (< sm): Smooth Upward Bottom Sheet */}
      <div
        className="fixed inset-0 z-50 sm:hidden flex flex-col justify-end"
        role="dialog"
        aria-modal="true"
        aria-label="Account Profile Menu"
      >
        <div
          className="fixed inset-0 bg-slate-950/45 animate-fadeIn"
          onClick={onClose}
        />

        <div
          style={{ paddingBottom: 'max(1.25rem, env(safe-area-inset-bottom))' }}
          className="relative z-10 bg-[var(--bg-surface)] rounded-t-[24px] border-t border-[var(--border-default)] shadow-[0_-16px_40px_-10px_rgba(17,24,39,0.25)] px-4 pt-3 max-h-[82vh] overflow-y-auto animate-sheet-up"
        >
          <div className="w-10 h-1 rounded-full bg-slate-300 mx-auto mb-3" />

          <div className="flex items-center justify-between gap-3 p-3 rounded-2xl bg-[var(--bg-canvas)] border border-[var(--border-default)] mb-2">
            <div className="flex items-center gap-3 min-w-0">
              {user?.avatarUrl ? (
                <img
                  src={user.avatarUrl}
                  alt={displayName}
                  className="w-11 h-11 rounded-full object-cover shrink-0 border border-[var(--border-default)]"
                />
              ) : (
                <div className="w-11 h-11 rounded-full bg-[#111827] text-white font-bold text-sm flex items-center justify-center shrink-0">
                  {displayName ? displayName.charAt(0).toUpperCase() : <User size={18} />}
                </div>
              )}
              <div className="min-w-0">
                <div className="text-sm font-bold text-[var(--text-primary)] truncate">{displayName}</div>
                {displaySub && (
                  <div className="text-[11px] font-medium text-[var(--text-secondary)] truncate">{displaySub}</div>
                )}
                <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#111827] text-white">
                    {roleLabel}
                  </span>
                  {selectedCompany?.shortCode && !isSuperAdmin && (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-white border border-[var(--border-default)] text-[var(--text-secondary)]">
                      {selectedCompany.shortCode}
                    </span>
                  )}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close profile menu"
              className="p-2 rounded-full bg-white border border-[var(--border-default)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] shrink-0 cursor-pointer"
            >
              <X size={16} />
            </button>
          </div>

          {menuLinks}
        </div>
      </div>

      {/* Tablet Small (sm..md): Anchored Top-Right Dropdown */}
      <div className="hidden sm:block md:hidden fixed inset-0 z-40" onClick={onClose}>
        <div
          onClick={(e) => e.stopPropagation()}
          className="absolute right-4 top-16 w-64 bg-[var(--bg-surface)] rounded-2xl border border-[var(--border-default)] shadow-2xl overflow-hidden animate-scale-in"
        >
          <div className="px-4 py-3 border-b border-[var(--border-default)] bg-[var(--bg-canvas)]">
            <div className="text-xs font-bold text-[var(--text-primary)] truncate">{displayName}</div>
            {displaySub && (
              <div className="text-[11px] font-medium text-[var(--text-secondary)] truncate">{displaySub}</div>
            )}
            <div className="inline-block mt-1 px-2 py-0.5 rounded text-[10px] font-bold bg-[#111827]/10 text-[var(--text-primary)]">
              {roleLabel}
            </div>
          </div>
          <div className="px-1">{menuLinks}</div>
        </div>
      </div>
    </>
  );
};

export default MobileProfileMenu;
