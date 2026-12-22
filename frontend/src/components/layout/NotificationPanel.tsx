import React, { useState } from 'react';
import { BellRing, Check, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { StatusText } from '../common/StatusText';

interface NotificationPanelProps {
  open: boolean;
  onClose: () => void;
}

export const NotificationPanel: React.FC<NotificationPanelProps> = ({ open, onClose }) => {
  const {
    notifications,
    unreadCount,
    markNotificationRead,
    markAllNotificationsRead,
    setActivePage,
  } = useApp();
  const [filter, setFilter] = useState<'All' | 'Critical' | 'Warning' | 'Info'>('All');

  if (!open) return null;

  const filtered = notifications.filter((n) =>
    filter === 'All' ? true : n.severity === filter
  );

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-[#0B1F3A]/40">
      <div
        className="w-full max-w-md bg-white h-full border-l border-[#DCE6F2] flex flex-col shadow-xl"
        role="dialog"
        aria-label="Operational Notifications"
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#E6EEF8]">
          <div className="flex items-center gap-2">
            <BellRing className="w-4 h-4 text-[#1D4ED8]" aria-hidden="true" />
            <h2 className="text-sm font-semibold text-[#0B1F3A] font-display">
              Dispatch &amp; Alert Feed ({unreadCount} unread)
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close notifications"
            className="p-1.5 text-[#5B7290] hover:text-[#0B1F3A] rounded-lg hover:bg-[#F4F8FC]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-5 py-3 border-b border-[#E6EEF8] flex items-center justify-between gap-2 bg-[#F8FBFF]">
          <div className="flex items-center gap-1">
            {(['All', 'Critical', 'Warning', 'Info'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setFilter(tab)}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors ${
                  filter === tab
                    ? 'bg-[#0B1F3A] text-white'
                    : 'text-[#4A6282] hover:text-[#0B1F3A]'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
          {unreadCount > 0 && (
            <button
              type="button"
              onClick={markAllNotificationsRead}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#1D4ED8] hover:underline whitespace-nowrap"
            >
              <Check className="w-3.5 h-3.5" /> Mark all read
            </button>
          )}
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-[#E6EEF8]">
          {filtered.length === 0 ? (
            <div className="p-8 text-center text-xs text-[#5B7290]">
              No notifications match the selected severity filter.
            </div>
          ) : (
            filtered.map((item) => (
              <div
                key={item.id}
                className={`p-4 transition-colors ${
                  item.read ? 'bg-white' : 'bg-[#F4F8FC]'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <StatusText status={item.severity} />
                  <span className="text-[11px] font-mono text-[#5B7290]">
                    {item.timestamp}
                  </span>
                </div>
                <p className="text-sm font-semibold text-[#0B1F3A]">{item.title}</p>
                <p className="mt-1 text-xs text-[#4A6282] leading-relaxed">
                  {item.message}
                </p>
                <div className="mt-3 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      markNotificationRead(item.id);
                      setActivePage(item.targetPage);
                      onClose();
                    }}
                    className="text-xs font-medium text-[#1D4ED8] hover:underline"
                  >
                    Open module
                  </button>
                  {!item.read && (
                    <button
                      type="button"
                      onClick={() => markNotificationRead(item.id)}
                      className="text-xs text-[#5B7290] hover:text-[#0B1F3A]"
                    >
                      Mark read
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
