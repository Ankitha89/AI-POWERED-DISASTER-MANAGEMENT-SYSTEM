import React from 'react';
import { Bell, Menu, UserCheck } from 'lucide-react';
import {
  getEffectiveRoleLabel,
  NAVIGATION_ITEMS,
  ROLE_CONFIGS,
} from '../../config/roles';
import { useApp } from '../../context/AppContext';

interface TopBarProps {
  onOpenMobileMenu: () => void;
  onOpenNotifications: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  onOpenMobileMenu,
}) => {
  const {
    user,
    activePage,
  } = useApp();

  if (!user) return null;

  const currentNav = NAVIGATION_ITEMS.find(
    (item) => item.id === activePage
  );

  const pageTitle = currentNav
    ? currentNav.label
    : 'Operations Overview';

  const sectionName = currentNav
    ? currentNav.section
    : 'Operations';

  return (
    <header className="h-16 bg-white border-b border-[#DCE6F2] px-4 sm:px-6 flex items-center justify-between gap-4 shrink-0">

      <div className="flex items-center gap-3 min-w-0">

        <button
          type="button"
          onClick={onOpenMobileMenu}
          className="p-2 -ml-2 text-[#0B1F3A] hover:bg-[#F4F8FC] rounded-lg lg:hidden"
          aria-label="Open navigation menu"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div className="min-w-0">
          <div className="flex items-center gap-2 text-xs text-[#5B7290]">

            <span className="hidden sm:inline">
              {sectionName}
            </span>

            <span
              className="hidden sm:inline"
              aria-hidden="true"
            >
              /
            </span>

            <span className="font-semibold text-[#0B1F3A] text-sm sm:text-base font-display truncate">
              {pageTitle}
            </span>

          </div>
        </div>
      </div>

      <div className="flex items-center gap-3 shrink-0">

        <div className="hidden md:flex items-center gap-2">

          <UserCheck
            className="w-4 h-4 text-[#1D4ED8] shrink-0"
            aria-hidden="true"
          />

          <span
            title="Authenticated account role. Sign out to change accounts."
            className="text-xs font-medium text-[#0B1F3A] bg-[#F4F8FC] border border-[#DCE6F2] rounded-lg px-2.5 py-1.5"
          >
            {ROLE_CONFIGS[user.role].label}
          </span>

        </div>

        <button
          type="button"
          disabled
          title="Live notifications are not yet integrated"
          aria-label="Notifications currently unavailable"
          className="relative p-2 text-slate-400 bg-[#F4F8FC] border border-[#DCE6F2] rounded-lg cursor-not-allowed shrink-0"
        >
          <Bell className="w-4 h-4" />
        </button>

        <div className="hidden sm:flex flex-col text-right pl-2 border-l border-[#E6EEF8]">

          <span className="text-xs font-semibold text-[#0B1F3A] whitespace-nowrap">
            {user.fullName}
          </span>

          <span className="text-[11px] text-[#5B7290] whitespace-nowrap">
            {getEffectiveRoleLabel(user)}
          </span>

        </div>

      </div>

    </header>
  );
};
