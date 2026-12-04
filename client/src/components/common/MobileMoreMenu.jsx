import React, { useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { X, ChevronRight, Compass } from 'lucide-react';
import NotificationBadge from './NotificationBadge';

/**
 * Polished Mobile "More" Bottom Sheet Drawer for remaining permitted modules.
 * Uses crisp solid surface with restrained elevation, Escape + backdrop close support.
 */
const MobileMoreMenu = ({
  isOpen,
  onClose,
  items = [],
  title = 'All Modules',
  subtitle = 'Authorized sections for your role',
  unreadCount = 0
}) => {
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen || items.length === 0) return null;

  const cleanPath = location.pathname.replace(/\/+$/, '') || '/';

  const isItemActive = (item) => {
    const base = (item.basePath || item.path || '').split('?')[0].replace(/\/+$/, '') || '/';
    if (item.end) return cleanPath === base;
    if (Array.isArray(item.matchPaths) && item.matchPaths.length > 0) {
      return item.matchPaths.some((mp) => cleanPath === mp || cleanPath.startsWith(mp + '/'));
    }
    return cleanPath === base || cleanPath.startsWith(base + '/');
  };

  return (
    <div
      className="fixed inset-0 z-50 md:hidden flex flex-col justify-end"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      {/* Subtle Backdrop */}
      <div
        className="fixed inset-0 bg-slate-950/45 animate-fadeIn"
        onClick={onClose}
      />

      {/* Crisp Solid Enterprise Sheet */}
      <div
        style={{ paddingBottom: 'max(5.5rem, calc(5rem + env(safe-area-inset-bottom)))' }}
        className="relative z-10 bg-[var(--bg-surface)] rounded-t-[24px] border-t border-[var(--border-default)] shadow-[0_-18px_45px_-12px_rgba(17,24,39,0.24)] px-4 pt-3 max-h-[80vh] overflow-y-auto animate-sheet-up"
      >
        <div className="w-10 h-1 rounded-full bg-slate-300 mx-auto mb-3" />

        <div className="flex items-center justify-between px-1 pb-3 mb-3 border-b border-[var(--border-default)]">
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-lg bg-[var(--bg-canvas)] border border-[var(--border-default)] text-[var(--text-primary)]">
              <Compass size={16} />
            </div>
            <div>
              <h3 className="text-sm font-bold text-[var(--text-primary)] leading-tight">{title}</h3>
              <p className="text-[11px] font-medium text-[var(--text-secondary)]">{subtitle}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close menu"
            className="p-2 rounded-full bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-[var(--border-default)] active:scale-95 transition-all cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          {items.map((item) => {
            const Icon = item.icon;
            const active = isItemActive(item);
            const showBadge = item.badgeKey === 'notifications' && unreadCount > 0;

            return (
              <button
                key={item.id || item.path}
                type="button"
                aria-current={active ? 'page' : undefined}
                onClick={() => {
                  onClose();
                  navigate(item.path);
                }}
                className={`group flex items-center gap-2.5 p-3 rounded-2xl border text-left transition-all duration-150 active:scale-[0.98] cursor-pointer ${
                  item.highlight
                    ? 'col-span-2 bg-[#111827] text-white border-[#111827] shadow-sm'
                    : active
                      ? 'bg-[var(--accent-purple-muted)] border-[var(--accent-purple)]/40 text-[var(--text-primary)] shadow-2xs'
                      : 'bg-[var(--bg-canvas)] hover:bg-[var(--bg-surface)] border-[var(--border-default)] text-[var(--text-primary)]'
                }`}
              >
                <div
                  className={`relative p-2 rounded-xl shrink-0 transition-transform duration-150 group-hover:scale-105 ${
                    item.highlight
                      ? 'bg-white/15 text-white'
                      : active
                        ? 'bg-[#111827] text-white'
                        : 'bg-[var(--bg-surface)] text-[var(--text-primary)] border border-[var(--border-default)]'
                  }`}
                >
                  <Icon size={17} />
                  {showBadge && (
                    <NotificationBadge
                      count={unreadCount}
                      className="absolute -top-1.5 -right-1.5"
                    />
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <div className={`text-xs font-bold truncate ${item.highlight ? 'text-white' : 'text-[var(--text-primary)]'}`}>
                    {item.label}
                  </div>
                  {item.subtitle && (
                    <div className={`text-[10px] truncate mt-0.5 ${item.highlight ? 'text-slate-300' : 'text-[var(--text-secondary)]'}`}>
                      {item.subtitle}
                    </div>
                  )}
                </div>

                <ChevronRight
                  size={14}
                  className={`shrink-0 ${item.highlight ? 'text-slate-300' : 'text-[var(--text-tertiary)]'}`}
                />
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default MobileMoreMenu;
