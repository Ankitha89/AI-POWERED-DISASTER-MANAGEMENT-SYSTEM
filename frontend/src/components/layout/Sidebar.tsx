import React, { useState, useEffect } from 'react';

import {
  Activity,
  ClipboardCheck,
  BarChart3,
  Building2,
  HandHeart,
  HeartHandshake,
  LayoutDashboard,
  LogOut,
  MapPin,
  PackageCheck,
  QrCode,
  Route,
  ShieldCheck,
  Users,
  X,
  ChevronRight,
  ChevronDown,
} from 'lucide-react';

import {
  getEffectiveAllowedPages,
  NAVIGATION_ITEMS,
  ROLE_CONFIGS,
} from '../../config/roles';

import { useApp } from '../../context/AppContext';
import { PageId } from '../../types/disaster';

interface SidebarProps {
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const SECTIONS = [
  'Operations',
  'Logistics & Field',
  'Community & Analytics',
] as const;

type SidebarSection = typeof SECTIONS[number];

const SECTION_ICONS = {
  Operations: LayoutDashboard,
  'Logistics & Field': PackageCheck,
  'Community & Analytics': Users,
};

const PAGE_ICONS: Record<
  PageId,
  React.ComponentType<{ className?: string }>
> = {
  auth: ShieldCheck,
  dashboard: LayoutDashboard,
  disasters: Activity,
  villages: MapPin,
  'ground-reports': ClipboardCheck,
  'relief-centres': Building2,
  roads: Route,
  resources: PackageCheck,
  families: QrCode,
  ngos: HandHeart,
  volunteers: Users,
  'citizen-portal': HeartHandshake,
  reports: BarChart3,
};

export const Sidebar: React.FC<SidebarProps> = ({
  mobileOpen,
  onCloseMobile,
}) => {
  const {
    user,
    activePage,
    setActivePage,
    toggleVolunteerMode,
    logout,
    liveDashboardData,
  } = useApp();

  // Operations is expanded by default.
  const [expandedSections, setExpandedSections] =
    useState<Record<SidebarSection, boolean>>({
      Operations: true,
      'Logistics & Field': false,
      'Community & Analytics': false,
    });

  // Automatically expand the section containing
  // the currently active page.
  useEffect(() => {
    const currentItem = NAVIGATION_ITEMS.find(
      (item) => item.id === activePage
    );

    if (currentItem) {
      setExpandedSections((previous) => {
        if (previous[currentItem.section]) {
          return previous;
        }

        return {
          ...previous,
          [currentItem.section]: true,
        };
      });
    }
  }, [activePage]);

  const toggleSection = (section: SidebarSection) => {
    setExpandedSections((previous) => ({
      ...previous,
      [section]: !previous[section],
    }));
  };

  if (!user) return null;

  const roleCfg = ROLE_CONFIGS[user.role];

  const allowedPages = getEffectiveAllowedPages(user);

  const visibleItems = NAVIGATION_ITEMS.filter((item) =>
    allowedPages.includes(item.id)
  );

  const getNavigationCount = (
    page: PageId
  ): number | null => {
    if (
      user.role !== 'government' ||
      !liveDashboardData
    ) {
      return null;
    }

    switch (page) {
      case 'disasters':
        return liveDashboardData.disasters.length;

      case 'villages':
        return liveDashboardData.villages.length;

      // Deferred module counts are temporarily hidden.
      // Restore these cases during the next development phase.
      // case 'relief-centres':
      //   return liveDashboardData.reliefCentres.length;
      // case 'roads':
      //   return liveDashboardData.roads.length;

      default:
        return null;
    }
  };

  const handleSelect = (page: PageId) => {
    setActivePage(page);
    onCloseMobile();
  };

  return (
    <>
      {/* MOBILE OVERLAY */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40
            bg-slate-950/60 backdrop-blur-sm lg:hidden"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed top-0 bottom-0 left-0 z-50
          h-screen w-[300px] max-w-[85vw]
          bg-[#101F35] text-white flex flex-col
          border-r border-white/10 shadow-2xl
          transition-transform duration-300
          lg:static lg:translate-x-0 lg:shadow-none ${
            mobileOpen
              ? 'translate-x-0'
              : '-translate-x-full'
          }`}
        aria-label="Primary sidebar navigation"
      >

        {/* BRANDING SECTION */}
        <div className="relative shrink-0 px-5 py-5
          border-b border-white/10 bg-[#101F35]">

          <button
            type="button"
            onClick={() => handleSelect('dashboard')}
            className="w-full flex items-center gap-3
              text-left group"
          >
            <div className="w-[52px] h-[52px]
              rounded-xl bg-blue-600 flex items-center
              justify-center shrink-0 shadow-lg
              shadow-blue-600/30 group-hover:bg-blue-500
              transition-all duration-200">

              <ShieldCheck
                className="w-8 h-8 text-white"
                strokeWidth={2.3}
              />

            </div>

            <div className="flex-1 min-w-0">
              <h1 className="sidebar-brand-title
                text-[15px] tracking-tight whitespace-nowrap">

                Disaster Command

              </h1>

              <p className="sidebar-brand-subtitle
                mt-1 whitespace-nowrap">

                MANAGEMENT SYSTEM

              </p>
            </div>
          </button>

          {/* MOBILE CLOSE */}
          <button
            type="button"
            onClick={onCloseMobile}
            className="absolute top-5 right-3 p-2
              text-slate-400 hover:text-white
              rounded-lg lg:hidden"
            aria-label="Close navigation"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* WORKSPACE CARD */}
        <div className="shrink-0 px-4 py-4
          border-b border-white/10">

          <div className="rounded-xl bg-[#1D2D43]
            border border-white/10 p-3
            hover:border-blue-400/40 transition-colors">

            <p className="text-[10px] font-bold uppercase
              tracking-[1.5px] text-blue-300 mb-2">

              Current Workspace

            </p>

            <p className="text-sm font-semibold
              text-white truncate">

              {user.organization}

            </p>

            <div className="flex items-center gap-2 mt-2">

              <span className="w-2 h-2 rounded-full
                bg-emerald-400 shrink-0" />

              <span className="text-xs text-slate-400
                truncate">

                {user.role === 'citizen' &&
                user.volunteerActive
                  ? 'Volunteer Field Mode'
                  : roleCfg.label}

              </span>
            </div>

            {user.role === 'citizen' && (
              <button
                type="button"
                onClick={() => toggleVolunteerMode()}
                className={`w-full mt-3 px-3 py-2
                  rounded-lg text-xs font-semibold
                  flex items-center justify-between
                  transition-colors ${
                    user.volunteerActive
                      ? 'bg-blue-600 text-white'
                      : 'bg-white/10 text-blue-100 hover:bg-white/15'
                  }`}
              >
                <span>
                  {user.volunteerActive
                    ? 'Volunteer Mode Active'
                    : 'Switch to Volunteer Mode'}
                </span>

                <span className="font-mono text-[10px]">
                  {user.volunteerActive ? 'ON' : 'OFF'}
                </span>
              </button>
            )}

          </div>
        </div>

        {/* COLLAPSIBLE NAVIGATION */}
        <nav className="flex-1 min-h-0 overflow-y-auto
          px-4 py-5 space-y-3">

          {SECTIONS.map((section, sectionIndex) => {
            const items = visibleItems.filter(
              (item) => item.section === section
            );

            if (items.length === 0) return null;

            const isExpanded = expandedSections[section];

            const hasActivePage = items.some(
              (item) => item.id === activePage
            );

            const SectionIcon = SECTION_ICONS[section];

            const sectionId =
              `sidebar-section-${sectionIndex}`;

            return (
              <div key={section}>

                {/* DROPDOWN SECTION HEADER */}
                <button
                  type="button"
                  onClick={() => toggleSection(section)}
                  aria-expanded={isExpanded}
                  aria-controls={sectionId}
                  className={`w-full flex items-center
                    gap-2.5 px-3 py-3 rounded-lg
                    text-left transition-colors
                    duration-200 ${
                      hasActivePage
                        ? 'bg-white/[0.07] text-blue-200'
                        : 'text-slate-400 hover:text-white hover:bg-white/[0.05]'
                    }`}
                >

                  <SectionIcon
                    className="w-4 h-4 shrink-0"
                  />

                  <span className="flex-1 text-[10px]
                    font-bold uppercase tracking-[1.2px]">

                    {section}

                  </span>

                  <ChevronDown
                    className={`w-4 h-4 shrink-0
                      transition-transform duration-300
                      motion-reduce:transition-none ${
                        isExpanded
                          ? 'rotate-180'
                          : 'rotate-0'
                      }`}
                  />

                </button>

                {/* ANIMATED DROPDOWN CONTENT */}
                <div
                  id={sectionId}
                  aria-hidden={!isExpanded}
                  className={`grid transition-[grid-template-rows,opacity]
                    duration-300 ease-in-out
                    motion-reduce:transition-none ${
                      isExpanded
                        ? 'grid-rows-[1fr] opacity-100'
                        : 'grid-rows-[0fr] opacity-0'
                    }`}
                >

                  <div className="min-h-0 overflow-hidden">

                    <ul className="space-y-1.5 pt-2 pb-1">

                      {items.map((item) => {
                        const Icon = PAGE_ICONS[item.id];

                        const isActive =
                          activePage === item.id;

                        const count =
                          getNavigationCount(item.id);

                        return (
                          <li key={item.id}>

                            <button
                              type="button"
                              onClick={() =>
                                handleSelect(item.id)
                              }
                              tabIndex={
                                isExpanded ? 0 : -1
                              }
                              disabled={!isExpanded}
                              aria-current={
                                isActive
                                  ? 'page'
                                  : undefined
                              }
                              title={item.label}
                              className={`group relative
                                w-full flex items-center
                                gap-3 px-3 py-3
                                rounded-xl text-[13px]
                                text-left font-medium
                                transition-all duration-200
                                ease-out ${
                                  isActive
                                    ? 'bg-blue-600 text-white shadow-lg shadow-blue-950/30'
                                    : 'text-slate-400 hover:text-white hover:bg-white/[0.07]'
                                }`}
                            >

                              {isActive && (
                                <span className="absolute
                                  left-0 top-2 bottom-2
                                  w-1 rounded-r-full
                                  bg-blue-200" />
                              )}

                              <Icon
                                className={`w-[18px]
                                  h-[18px] shrink-0 ${
                                    isActive
                                      ? 'text-white'
                                      : 'text-slate-400 group-hover:text-blue-300'
                                  }`}
                              />

                              <span className="flex-1 min-w-0 whitespace-normal break-words leading-snug">

                                {item.label}

                              </span>

                              {count !== null && (
                                <span
                                  className={`min-w-[24px]
                                    px-2 py-0.5
                                    rounded-full text-[10px]
                                    font-bold text-center ${
                                      isActive
                                        ? 'bg-white/20 text-white'
                                        : 'bg-slate-700 text-slate-300 group-hover:bg-blue-500/20 group-hover:text-blue-200'
                                    }`}
                                >
                                  {count}
                                </span>
                              )}

                              {isActive && (
                                <ChevronRight
                                  className="w-4 h-4
                                    text-blue-100 shrink-0"
                                />
                              )}

                            </button>

                          </li>
                        );
                      })}

                    </ul>
                  </div>
                </div>
              </div>
            );
          })}

        </nav>

        {/* LOGOUT FOOTER */}
        <div className="shrink-0 p-4
          border-t border-white/10 bg-[#101F35]">

          <button
            type="button"
            onClick={logout}
            className="w-full flex items-center gap-3
              px-3 py-3 rounded-xl text-[13px]
              font-medium text-slate-400
              hover:text-red-300 hover:bg-red-500/10
              transition-colors"
          >

            <LogOut className="w-[18px] h-[18px]
              shrink-0 text-red-400" />

            <span className="flex-1 text-left">
              Sign Out
            </span>

          </button>

          <p className="mt-3 pt-3
            border-t border-white/[0.07]
            text-[10px] text-slate-500 text-center">

            Disaster Management Platform

          </p>

        </div>

      </aside>
    </>
  );
};