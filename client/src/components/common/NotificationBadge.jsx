import React from 'react';

/**
 * Shared Notification Badge indicator used identically in Desktop/Mobile Headers,
 * Bottom Navigation items, and More Menu entries.
 */
const NotificationBadge = ({ count = 0, dotOnly = false, className = '' }) => {
  const num = Number(count) || 0;
  if (num <= 0) return null;

  if (dotOnly) {
    return (
      <span
        aria-hidden="true"
        className={`w-2 h-2 rounded-full bg-[#EF4444] ring-2 ring-white dark:ring-[#111827] ${className}`}
      />
    );
  }

  return (
    <span
      aria-label={`${num} unread`}
      className={`min-w-[16px] h-4 px-1 rounded-full bg-[#EF4444] text-[9px] font-bold text-white flex items-center justify-center leading-none ring-2 ring-white dark:ring-[#111827] ${className}`}
    >
      {num > 9 ? '9+' : num}
    </span>
  );
};

export default NotificationBadge;
