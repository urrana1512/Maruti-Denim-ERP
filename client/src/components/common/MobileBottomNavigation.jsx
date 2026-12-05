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
            const label = item.mobileLabel || item.label;
            const showItemNotifBadge = item.badgeKey === 'notifications' && unreadCount > 0;

            if (isCenter) {
              return (
                <button
                  key={item.id}
                  type="button"
                  ref={(el) => {
                    itemRefs.current[item.id] = el;
                  }}
                  onClick={() => handleNavigate(item)}
                  aria-label={item.label}
                  aria-current={isActive ? 'page' : undefined}
                  className="relative z-10 flex flex-col items-center justify-center px-1.5 -mt-4 group active:scale-95 transition-transform duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#111827] rounded-2xl"
                >
                  <span
                    className={`w-12 h-12 rounded-2xl flex items-center justify-center shadow-[0_8px_20px_-4px_rgba(15,23,42,0.35)] border-2 border-[var(--bg-surface,#ffffff)] transition-all duration-200 ${
                      isActive
                        ? 'bg-[#1D4ED8] text-white scale-105 ring-2 ring-[#2563EB]/30'
                        : 'bg-[var(--nav-pill-bg,#111827)] text-[var(--nav-pill-text,#ffffff)] group-hover:bg-[#1F2937]'
                    }`}
                  >
                    <Icon className="w-5 h-5" strokeWidth={2.3} />
                  </span>
                  <span
                    className={`mt-1 text-[10px] font-semibold tracking-tight leading-none transition-colors ${
                      isActive
                        ? 'text-[var(--text-primary,#111827)]'
                        : 'text-[var(--nav-text-muted,#6B7280)]'
                    }`}
                  >
                    {label}
                  </span>
                </button>
              );
            }

            return (
              <button
                key={item.id}
                type="button"
                ref={(el) => {
                  itemRefs.current[item.id] = el;
                }}
                onClick={() => handleNavigate(item)}
                aria-label={item.label}
                aria-current={isActive ? 'page' : undefined}
                className={`relative z-10 flex-1 min-w-0 flex flex-col items-center justify-center py-2 px-1 rounded-[18px] transition-colors duration-200 active:scale-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#111827] ${
                  isActive
                    ? 'text-[var(--nav-pill-text,#ffffff)]'
                    : 'text-[var(--nav-text-muted,#6B7280)] hover:text-[var(--text-primary,#111827)]'
                }`}
              >
                <span
                  className={`relative inline-flex items-center justify-center transition-transform duration-200 ${
                    isActive ? 'scale-110' : 'scale-100'
                  }`}
                >
                  <Icon className="w-[18px] h-[18px]" strokeWidth={isActive ? 2.25 : 1.9} />
                  {showItemNotifBadge && (
                    <NotificationBadge
                      count={unreadCount}
                      className="absolute -top-1.5 -right-2 ring-2 ring-[var(--bg-surface,#ffffff)]"
                    />
                  )}
                </span>
                <span
                  className={`mt-1 text-[10px] leading-none truncate max-w-full transition-all duration-200 ${
                    isActive ? 'font-bold opacity-100' : 'font-medium opacity-90'
                  }`}
                >
                  {label}
                </span>
              </button>
            );
          })}

          {moreItems.length > 0 && (
            <button
              type="button"
              ref={(el) => {
                itemRefs.current.__more__ = el;
              }}
              onClick={handleToggleMore}
              aria-label="More navigation modules"
              aria-expanded={moreOpen}
              aria-current={activeInMore ? 'page' : undefined}
              className={`relative z-10 flex-1 min-w-0 flex flex-col items-center justify-center py-2 px-1 rounded-[18px] transition-colors duration-200 active:scale-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#111827] ${
                activeInMore || moreOpen
                  ? 'text-[var(--nav-pill-text,#ffffff)]'
                  : 'text-[var(--nav-text-muted,#6B7280)] hover:text-[var(--text-primary,#111827)]'
              }`}
            >
              <span
                className={`relative inline-flex items-center justify-center transition-transform duration-200 ${
                  activeInMore || moreOpen ? 'scale-110' : 'scale-100'
                }`}
              >
                <MoreHorizontal
                  className="w-[18px] h-[18px]"
                  strokeWidth={activeInMore || moreOpen ? 2.25 : 1.9}
                />
                {hasMoreNotifBadge && (
                  <NotificationBadge
                    count={unreadCount}
                    className="absolute -top-1.5 -right-2 ring-2 ring-[var(--bg-surface,#ffffff)]"
                  />
                )}
              </span>
              <span
                className={`mt-1 text-[10px] leading-none truncate max-w-full transition-all duration-200 ${
                  activeInMore || moreOpen ? 'font-bold opacity-100' : 'font-medium opacity-90'
                }`}
              >
                More
              </span>
            </button>
          )}
        </div>
      </nav>

      <MobileMoreMenu
        isOpen={moreOpen}
        onClose={() => setMoreOpen(false)}
        items={moreItems}
        title={moreTitle}
        subtitle={moreSubtitle}
        unreadCount={unreadCount}
      />
    </>
  );
};

export default MobileBottomNavigation;
