import React, { useState, useRef, useLayoutEffect, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { MoreHorizontal } from 'lucide-react';
import NotificationBadge from './NotificationBadge';
import MobileMoreMenu from './MobileMoreMenu';

/**
 * Floating Pill Bottom Navigation for Mobile (< md / 768px).
 * - Crisp solid surface + soft elevation (no heavy blur, no neon gradients)
 * - Smooth sliding active indicator aligned via DOM measurement
 * - Optional raised center quick-create shortcut when permitted (`mobileSlot === 'center'`)
 * - Shared NotificationBadge synced with header unread count
 * - Progressive haptic tap cue (suppressed when prefers-reduced-motion)
 * - Accessible <nav> landmark & aria-current="page"
 */
const MobileBottomNavigation = ({
  primaryItems = [],
  moreItems = [],
  unreadCount = 0,
  moreTitle = 'All Modules',
  moreSubtitle = 'Authorized sections for your role'
}) => {
  const location = useLocation();
  const navigate = useNavigate();
  const [moreOpen, setMoreOpen] = useState(false);
  const [indicator, setIndicator] = useState({ left: 0, width: 0, visible: false });

  const containerRef = useRef(null);
  const itemRefs = useRef({});

  // Close drawer automatically on route change
  useEffect(() => {
    setMoreOpen(false);
  }, [location.pathname, location.search]);

  const cleanPath = location.pathname.replace(/\/+$/, '') || '/';

  const isRouteActive = (item) => {
    if (!item) return false;
    const base = (item.basePath || item.path || '').split('?')[0].replace(/\/+$/, '') || '/';
    if (item.end) return cleanPath === base;
    if (Array.isArray(item.matchPaths) && item.matchPaths.length > 0) {
      return item.matchPaths.some((mp) => cleanPath === mp || cleanPath.startsWith(mp + '/'));
    }
    return cleanPath === base || cleanPath.startsWith(base + '/');
  };

  const activePrimary = primaryItems.find(isRouteActive);
  const activeInMore = !activePrimary && moreItems.some(isRouteActive);
  const activeKey = activePrimary ? activePrimary.id : activeInMore || moreOpen ? '__more__' : null;
  const activeIsCenter = activePrimary?.mobileSlot === 'center';

  const hasMoreNotifBadge =
    unreadCount > 0 && moreItems.some((item) => item.badgeKey === 'notifications');

  // Keep sliding pill aligned to the active non-center slot
  useLayoutEffect(() => {
    const updateIndicator = () => {
      if (!activeKey || activeIsCenter) {
        setIndicator((prev) => (prev.visible ? { ...prev, visible: false } : prev));
        return;
      }
      const el = itemRefs.current[activeKey];
      const container = containerRef.current;
      if (el && container) {
        setIndicator({
          left: el.offsetLeft,
          width: el.offsetWidth,
          visible: true
        });
      } else {
        setIndicator((prev) => (prev.visible ? { ...prev, visible: false } : prev));
      }
    };

    updateIndicator();
    window.addEventListener('resize', updateIndicator);
    return () => window.removeEventListener('resize', updateIndicator);
  }, [activeKey, activeIsCenter, primaryItems.length, moreItems.length]);

  const triggerHaptic = () => {
    if (typeof window === 'undefined') return;
    const prefersReduced =
      window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!prefersReduced && typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      try {
        navigator.vibrate(8);
      } catch {
        // Silently ignore unsupported contexts
      }
    }
  };

  const handleNavigate = (item) => {
    triggerHaptic();
    if (item.path) {
      navigate(item.path);
    }
  };

  const handleToggleMore = () => {
    triggerHaptic();
    setMoreOpen((prev) => !prev);
  };

  if (primaryItems.length === 0 && moreItems.length === 0) {
    return null;
  }

  return (
    <>
      <nav
        aria-label="Primary Mobile Navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 pointer-events-none px-3 flex justify-center"
        style={{ paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom, 0px))' }}
      >
        <div
          ref={containerRef}
          className="pointer-events-auto relative w-full max-w-md rounded-[24px] px-1.5 py-1.5 flex items-center justify-between gap-0.5 bg-[var(--bg-surface,#ffffff)] border border-[var(--border-subtle,#E5E7EB)] shadow-[0_12px_32px_-8px_rgba(15,23,42,0.16),0_4px_12px_-2px_rgba(15,23,42,0.06)]"
        >
          {/* Smooth sliding pill behind active standard slot */}
          <div
            aria-hidden="true"
            className="absolute top-1.5 bottom-1.5 rounded-[18px] bg-[var(--nav-pill-bg,#111827)] transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] pointer-events-none"
            style={{
              left: `${indicator.left}px`,
              width: `${indicator.width}px`,
              opacity: indicator.visible ? 1 : 0
            }}
          />

          {primaryItems.map((item) => {
            const isActive = activePrimary?.id === item.id;
            const isCenter = item.mobileSlot === 'center';
            const Icon = item.mobileIcon || item.icon;