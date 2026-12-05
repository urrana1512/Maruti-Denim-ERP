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