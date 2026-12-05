import React, { useState, useEffect, useRef } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Bell, Shield } from 'lucide-react';
import NotificationBadge from './NotificationBadge';
import MobileProfileMenu from './MobileProfileMenu';

/**
 * Redesigned Mobile Header (< md / 768px):
 * - Left: brand emblem + compact company name / role subtitle
 * - Right: Notification bell (when allowed) + round profile avatar opening MobileProfileMenu
 * - Below bar: clean responsive sub-row with current page title & optional extra controls
 * - Applies env(safe-area-inset-top)
 * - Fast scroll-aware hide on scroll down & instant reveal on scroll up
 *   (disabled on /material-inward/manage where sticky headers live, and under prefers-reduced-motion)
 */
const MobileHeader = ({
  pageTitle = 'Overview',
  pageSubtitle = '',
  user,
  selectedCompany,
  isAdmin = false,
  isSuperAdmin = false,
  unreadCount = 0,
  canViewNotifications = true,
  notificationsPath = '/notifications',
  onLogout,
  rightExtra = null,
  scrollContainerRef = null
}) => {
  const location = useLocation();
  const navigate = useNavigate();
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [hidden, setHidden] = useState(false);

  const lastScrollTop = useRef(0);

  // Reset visibility on route navigation
  useEffect(() => {
    setHidden(false);
    setProfileMenuOpen(false);
    lastScrollTop.current = 0;
  }, [location.pathname]);

  // Fast, subtle scroll-aware header hide/reveal
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const disableScrollHide =
      location.pathname.startsWith('/material-inward/manage') ||
      (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) ||
      profileMenuOpen;

    if (disableScrollHide) {
      setHidden(false);
      return;
    }

    const handleScroll = (event) => {
      const target =
        scrollContainerRef?.current ||
        (event?.target && event.target !== document && event.target.scrollTop !== undefined
          ? event.target
          : null);

      const currentY = target ? target.scrollTop : window.scrollY || document.documentElement.scrollTop || 0;
      const delta = currentY - lastScrollTop.current;

      if (currentY <= 24) {
        setHidden(false);
      } else if (delta > 8 && currentY > 64) {
        setHidden(true);
      } else if (delta < -4) {
        setHidden(false);
      }

      lastScrollTop.current = currentY;
    };

    const el = scrollContainerRef?.current;
    if (el) {
      el.addEventListener('scroll', handleScroll, { passive: true });
      return () => el.removeEventListener('scroll', handleScroll);
    }

    window.addEventListener('scroll', handleScroll, { passive: true });
    document.addEventListener('scroll', handleScroll, { capture: true, passive: true });
    return () => {
      window.removeEventListener('scroll', handleScroll);
      document.removeEventListener('scroll', handleScroll, { capture: true });
    };
  }, [location.pathname, profileMenuOpen, scrollContainerRef]);

  const homePath = isSuperAdmin
    ? '/superadmin/dashboard'
    : isAdmin && location.pathname.startsWith('/admin')
      ? '/admin/dashboard'
      : '/dashboard';

  const brandName = isSuperAdmin
    ? 'Maruti Group'
    : selectedCompany?.shortName || selectedCompany?.name || 'Maruti Denim';

  const roleTag = isSuperAdmin
    ? 'Super Admin Console'
    : isAdmin && location.pathname.startsWith('/admin')
      ? 'Company Admin'
      : selectedCompany?.code || 'Gate Pass System';

  const displayName = user?.name || (isSuperAdmin ? 'Super Admin' : 'User');
  const avatarInitials = displayName
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('') || 'U';
  const avatarSrc = user?.avatarUrl || user?.profileImage || user?.avatar || null;
  const companyLogo = selectedCompany?.logoUrl || '/Maruti denim logo.png';
  const [logoError, setLogoError] = useState(false);

  return (
    <>
      <header
        className={`md:hidden sticky top-0 z-30 bg-[var(--bg-surface,#ffffff)] border-b border-[var(--border-subtle,#E5E7EB)] shadow-[0_2px_10px_-4px_rgba(15,23,42,0.06)] transition-transform duration-200 ease-out will-change-transform ${
          hidden ? '-translate-y-full' : 'translate-y-0'
        }`}
        style={{ paddingTop: 'env(safe-area-inset-top, 0px)' }}
      >
        {/* Top Row: Left Brand + Right Bell & Avatar */}
        <div className="h-14 px-3.5 flex items-center justify-between gap-2">
          <Link
            to={homePath}
            className="flex items-center gap-2.5 min-w-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#111827] rounded-xl py-1 pr-1"
          >
            <div className="w-8 h-8 rounded-xl bg-[var(--bg-surface,#ffffff)] border border-[var(--border-subtle,#EBEFF2)] text-white flex items-center justify-center shrink-0 shadow-xs overflow-hidden p-1">
              {isSuperAdmin ? (
                <div className="w-full h-full rounded-lg bg-[#111827] flex items-center justify-center">
                  <Shield className="w-4 h-4 text-[#FACC15]" strokeWidth={2.2} />
                </div>
              ) : !logoError ? (
                <img
                  src={companyLogo}
                  alt={brandName}
                  onError={() => setLogoError(true)}
                  className="w-full h-full object-contain"
                />
              ) : (
                <div className="w-full h-full rounded-lg bg-[#111827] flex items-center justify-center">
                  <span className="text-[11px] font-extrabold tracking-tight">MD</span>
                </div>
              )}
            </div>
            <div className="min-w-0">
              <p className="text-sm font-bold text-[var(--text-primary,#111827)] truncate leading-tight">
                {brandName}
              </p>
              <p className="text-[10.5px] font-medium text-[var(--text-muted,#6B7280)] truncate leading-tight">
                {roleTag}
              </p>
            </div>
          </Link>

          <div className="flex items-center gap-2 shrink-0">
            {canViewNotifications && (
              <button
                type="button"
                onClick={() => navigate(notificationsPath)}
                aria-label={`Notifications${unreadCount > 0 ? `, ${unreadCount} unread` : ''}`}
                className="relative w-9 h-9 rounded-full bg-[var(--bg-muted,#F3F4F6)] hover:bg-[#E5E7EB] text-[var(--text-primary,#111827)] flex items-center justify-center transition-colors active:scale-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#111827]"
              >
                <Bell className="w-[18px] h-[18px]" strokeWidth={2} />
                {unreadCount > 0 && (
                  <NotificationBadge
                    count={unreadCount}
                    className="absolute -top-0.5 -right-0.5 ring-2 ring-[var(--bg-surface,#ffffff)]"
                  />
                )}
              </button>
            )}

            <button
              type="button"
              onClick={() => setProfileMenuOpen(true)}
              aria-label={`Open profile menu for ${displayName}`}
              aria-expanded={profileMenuOpen}
              className="w-9 h-9 rounded-full bg-[#111827] text-white border border-[var(--border-subtle,#E5E7EB)] shadow-sm flex items-center justify-center overflow-hidden transition-transform active:scale-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-1 focus-visible:ring-[#111827]"
            >
              {avatarSrc ? (
                <img src={avatarSrc} alt={displayName} className="w-full h-full object-cover" />
              ) : (
                <span className="text-xs font-bold tracking-tight">{avatarInitials}</span>
              )}
            </button>
          </div>
        </div>

        {/* Sub-Row: Active Page Title + Optional Actions/Selector */}
        <div className="px-3.5 pb-2.5 pt-0.5 flex items-center justify-between gap-2 border-t border-[var(--border-subtle,#F3F4F6)]/70">
          <div className="min-w-0">
            <h1 className="text-[13px] font-bold text-[var(--text-primary,#111827)] truncate leading-tight">
              {pageTitle}
            </h1>
            {pageSubtitle && (
              <p className="text-[11px] text-[var(--text-muted,#6B7280)] truncate leading-tight mt-0.5">
                {pageSubtitle}
              </p>
            )}
          </div>
          {rightExtra && <div className="shrink-0 flex items-center gap-1.5">{rightExtra}</div>}
        </div>
      </header>

      <MobileProfileMenu
        isOpen={profileMenuOpen}
        onClose={() => setProfileMenuOpen(false)}
        user={user}
        selectedCompany={selectedCompany}
        isAdmin={isAdmin}
        isSuperAdmin={isSuperAdmin}
        unreadCount={unreadCount}
        onLogout={onLogout}
      />
    </>
  );
};

export default MobileHeader;
