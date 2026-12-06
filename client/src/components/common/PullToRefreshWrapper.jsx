import React, { useState, useRef } from 'react';
import { RefreshCw } from 'lucide-react';

/**
 * Lightweight Mobile Pull-to-Refresh wrapper.
 * Only activates on mobile viewports (< 768px) when scrolled cleanly to the top
 * and when prefers-reduced-motion is not enabled.
 * Dispatches `window` event `maruti-pull-refresh` so list/dashboard pages can reuse
 * their existing refresh fetch logic.
 */
const PullToRefreshWrapper = ({ scrollContainerRef = null, children }) => {
  const [pullDistance, setPullDistance] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const startYRef = useRef(null);
  const activePullRef = useRef(false);

  const THRESHOLD = 68;
  const MAX_PULL = 96;

  const isDisabled = () => {
    if (typeof window === 'undefined') return true;
    if (window.innerWidth >= 768) return true;
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return true;
    }
    return false;
  };

  const getScrollTop = () => {
    if (scrollContainerRef?.current) {
      return scrollContainerRef.current.scrollTop;
    }
    return window.scrollY || document.documentElement.scrollTop || 0;
  };

  const handleTouchStart = (e) => {
    if (refreshing || isDisabled()) return;
    if (getScrollTop() > 2) return;
    if (e.touches && e.touches.length === 1) {
      startYRef.current = e.touches[0].clientY;
      activePullRef.current = false;
    }
  };

  const handleTouchMove = (e) => {
    if (startYRef.current === null || refreshing || isDisabled()) return;
    if (getScrollTop() > 2) {
      startYRef.current = null;
      setPullDistance(0);
      return;
    }
    const currentY = e.touches[0].clientY;
    const rawDelta = currentY - startYRef.current;

    if (rawDelta > 12) {
      activePullRef.current = true;
      const damped = Math.min(MAX_PULL, Math.round((rawDelta - 12) * 0.55));
      setPullDistance(damped);
    } else if (activePullRef.current) {
      setPullDistance(0);
    }
  };

  const handleTouchEnd = () => {
    if (startYRef.current === null) return;
    startYRef.current = null;

    if (activePullRef.current && pullDistance >= THRESHOLD) {
      setRefreshing(true);
      setPullDistance(48);
      window.dispatchEvent(new CustomEvent('maruti-pull-refresh'));
      window.setTimeout(() => {
        setRefreshing(false);
        setPullDistance(0);
      }, 750);
    } else {
      setPullDistance(0);
    }
    activePullRef.current = false;
  };

  const showIndicator = pullDistance > 8 || refreshing;

  return (
    <div
      className="relative w-full min-w-0"
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      onTouchCancel={handleTouchEnd}
    >
      {showIndicator && (
        <div
          className="md:hidden flex items-center justify-center overflow-hidden transition-all duration-150"
          style={{ height: `${Math.max(0, pullDistance)}px` }}
          aria-live="polite"
        >
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[var(--bg-surface,#ffffff)] border border-[var(--border-default,#EBEFF2)] shadow-sm text-[11px] font-semibold text-[var(--text-primary,#111827)]">
            <RefreshCw
              className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin text-[#2563EB]' : ''}`}
              style={
                !refreshing
                  ? { transform: `rotate(${Math.min(180, pullDistance * 2.5)}deg)` }
                  : undefined
              }
            />
            <span>
              {refreshing
                ? 'Refreshing...'
                : pullDistance >= THRESHOLD
                  ? 'Release to refresh'
                  : 'Pull to refresh'}
            </span>
          </div>
        </div>
      )}
      {children}
    </div>
  );
};

export default PullToRefreshWrapper;
