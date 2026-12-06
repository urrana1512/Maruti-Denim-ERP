import React, { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';

/**
 * Wraps the active route outlet with smooth directional slide/fade animations
 * between primary bottom-navigation tabs, fade-only for secondary/detail routes,
 * and post-transition focus management for keyboard and screen-reader users.
 */
const PageTransitionWrapper = ({ routeOrder = [], scrollContainerRef = null, children }) => {
  const location = useLocation();
  const wrapperRef = useRef(null);
  const isFirstMount = useRef(true);

  const resolveOrderIndex = (pathname) => {
    if (!routeOrder || routeOrder.length === 0) return -1;
    const clean = pathname.replace(/\/+$/, '') || '/';
    const exactIdx = routeOrder.findIndex((p) => clean === p);
    if (exactIdx !== -1) return exactIdx;

    let bestIdx = -1;
    let bestLen = -1;
    routeOrder.forEach((p, idx) => {
      if (clean.startsWith(p + '/') && p.length > bestLen) {
        bestIdx = idx;
        bestLen = p.length;
      }
    });
    return bestIdx;
  };

  const transitionRef = useRef(null);
  if (transitionRef.current === null) {
    transitionRef.current = {
      path: location.pathname,
      index: resolveOrderIndex(location.pathname),
      anim: 'animate-page-enter'
    };
  } else if (transitionRef.current.path !== location.pathname) {
    const prevIdx = transitionRef.current.index;
    const nextIdx = resolveOrderIndex(location.pathname);

    // Directional slide ONLY when transitioning between two ordered bottom-nav tabs;
    // otherwise fall back cleanly to fade-only transition.
    let nextAnim = 'animate-page-enter';
    if (prevIdx !== -1 && nextIdx !== -1 && prevIdx !== nextIdx) {
      nextAnim = nextIdx > prevIdx ? 'animate-page-forward' : 'animate-page-backward';
    }

    transitionRef.current = {
      path: location.pathname,
      index: nextIdx,
      anim: nextAnim
    };
  }

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const prefersReduced =
      window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (window.innerWidth < 768) {
      const container = scrollContainerRef?.current;
      if (container && typeof container.scrollTo === 'function') {
        container.scrollTo({ top: 0, behavior: prefersReduced ? 'auto' : 'smooth' });
      } else {
        window.scrollTo({ top: 0, behavior: prefersReduced ? 'auto' : 'smooth' });
      }
    }

    if (isFirstMount.current) {
      isFirstMount.current = false;
      return;
    }

    // Move focus to the new page's main heading after transition settles
    const delay = prefersReduced ? 20 : 250;
    const timer = window.setTimeout(() => {
      const container = wrapperRef.current;
      if (!container) return;
      const heading = container.querySelector('[data-page-heading], h1, h2');
      if (heading && typeof heading.focus === 'function') {
        if (!heading.hasAttribute('tabindex')) {
          heading.setAttribute('tabindex', '-1');
          heading.classList.add('outline-none');
        }
        heading.focus({ preventScroll: true });
      }
    }, delay);

    return () => window.clearTimeout(timer);
  }, [location.pathname, scrollContainerRef]);

  return (
    <div
      ref={wrapperRef}
      key={location.pathname}
      className={`${transitionRef.current.anim} w-full min-w-0`}
    >
      {children}
    </div>
  );
};

export default PageTransitionWrapper;
