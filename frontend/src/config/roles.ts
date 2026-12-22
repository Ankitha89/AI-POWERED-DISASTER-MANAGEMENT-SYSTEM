import { PageId, UserAccount, UserRole } from '../types/disaster';

export interface RoleConfig {
  id: UserRole;
  label: string;
  shortLabel: string;
  description: string;
  defaultOrg: string;
  defaultUser: string;
  defaultEmail: string;
  allowedPages: PageId[];
  canWriteDisasters: boolean;
  canAllocateResources: boolean;
  canManageReliefCentres: boolean;
  canApproveGrants: boolean;
  dashboardHeadline: string;
  dashboardSubtitle: string;
}

export const VOLUNTEER_MODE_PAGES: PageId[] = [
  'dashboard',
  'disasters',
  'villages',
  'relief-centres',
  'roads',
  'families',
  'volunteers',
  'citizen-portal',
];

export const ROLE_CONFIGS: Record<UserRole, RoleConfig> = {
  government: {
    id: 'government',
    label: 'Government Authorities',
    shortLabel: 'Govt Authority',
    description: 'Full operational command across disaster telemetry, severity scoring, road corridors, relief centres, and resource dispatch.',
    defaultOrg: 'State Disaster Management Authority',
    defaultUser: 'Dr. Arvind Menon',
    defaultEmail: 'a.menon@sdma.gov',
    allowedPages: [
      'dashboard',
      'disasters',
      'villages',
      'ground-reports',
      'relief-centres',
      'roads',
      'resources',
      'families',
      'ngos',
      'volunteers',
      'citizen-portal',
      'reports',
    ],
    canWriteDisasters: true,
    canAllocateResources: true,
    canManageReliefCentres: true,
    canApproveGrants: true,
    dashboardHeadline: 'State Emergency Operations Overview',
    dashboardSubtitle: 'Unified situational awareness across active disaster zones, evacuation corridors, and stock allocations.',
  },
  ngo: {
    id: 'ngo',
    label: 'NGOs',
    shortLabel: 'NGO Partner',
    description: 'Coordinate relief camp operations, log supply contributions, manage partner volunteers, and track village needs.',
    defaultOrg: 'Coastal Relief Foundation',
    defaultUser: 'Meera Nair',
    defaultEmail: 'meera.nair@coastalrelief.org',
    allowedPages: [
      'dashboard',
      'disasters',
      'villages',
      'relief-centres',
      'roads',
      'resources',
      'families',
      'ngos',
      'volunteers',
      'reports',
    ],
    canWriteDisasters: false,
    canAllocateResources: true,
    canManageReliefCentres: true,
    canApproveGrants: false,
    dashboardHeadline: 'NGO Field Operations & Supply Coordination',
    dashboardSubtitle: 'Monitor village demand gaps, active partner shelters, and pledged relief dispatches.',
  },
  citizen: {
    id: 'citizen',
    label: 'Citizens & Volunteers',
    shortLabel: 'Citizen',
    description: 'Unified community account: locate open shelters, passable roads, family QR passes, report incidents or donate—and switch to Volunteer Field Mode anytime.',
    defaultOrg: 'Public Resident & Volunteer Portal',
    defaultUser: 'Ananya Deshmukh',
    defaultEmail: 'ananya.d@community-relief.org',
    allowedPages: [
      'dashboard',
      'disasters',
      'relief-centres',
      'roads',
      'families',
      'citizen-portal',
    ],
    canWriteDisasters: false,
    canAllocateResources: false,
    canManageReliefCentres: false,
    canApproveGrants: false,
    dashboardHeadline: 'Public Safety Advisory & Shelter Locator',
    dashboardSubtitle: 'Live district advisories, nearest open relief shelters, passable roads, and community reporting.',
  },
  funding: {
    id: 'funding',
    label: 'Funding Authorities',
    shortLabel: 'Funding Authority',
    description: 'Audit resource procurement gaps, oversee NGO grant utilization, verify donor ledgers, and export financial analytics.',
    defaultOrg: 'National Disaster Relief Fund',
    defaultUser: 'Vikramaditya Rao',
    defaultEmail: 'v.rao@ndrf-finance.gov',
    allowedPages: [
      'dashboard',
      'disasters',
      'villages',
      'resources',
      'ngos',
      'citizen-portal',
      'reports',
    ],
    canWriteDisasters: false,
    canAllocateResources: true,
    canManageReliefCentres: false,
    canApproveGrants: true,
    dashboardHeadline: 'Relief Financing & Procurement Oversight',
    dashboardSubtitle: 'Track emergency capital disbursement, NGO contribution compliance, and district supply deficits.',
  },
};

export function getEffectiveAllowedPages(user: UserAccount | null): PageId[] {
  if (!user) return [];
  if (user.role === 'citizen' && user.volunteerActive) {
    return VOLUNTEER_MODE_PAGES;
  }
  return ROLE_CONFIGS[user.role].allowedPages;
}

export function getEffectiveRoleLabel(user: UserAccount): string {
  if (user.role === 'citizen' && user.volunteerActive) {
    return 'Volunteer Mode';
  }
  return ROLE_CONFIGS[user.role].shortLabel;
}

export interface NavItemConfig {
  id: PageId;
  label: string;
  section: 'Operations' | 'Logistics & Field' | 'Community & Analytics';
}

export const NAVIGATION_ITEMS: NavItemConfig[] = [
  { id: 'dashboard', label: 'Main Dashboard', section: 'Operations' },
  { id: 'disasters', label: 'Disaster Monitoring', section: 'Operations' },
  { id: 'villages', label: 'Affected Villages & Severity', section: 'Operations' },
  { id: 'ground-reports', label: 'Ground Report Verification', section: 'Operations' },
  { id: 'relief-centres', label: 'Relief Centre Management', section: 'Logistics & Field' },
  { id: 'roads', label: 'Road & Route Monitoring', section: 'Logistics & Field' },
  { id: 'resources', label: 'Resource Inventory & Allocation', section: 'Logistics & Field' },
  { id: 'families', label: 'Family Registration & QR', section: 'Logistics & Field' },
  { id: 'ngos', label: 'NGO Management', section: 'Community & Analytics' },
  { id: 'volunteers', label: 'Volunteer Management', section: 'Community & Analytics' },
  { id: 'citizen-portal', label: 'Citizen Reports & Donations', section: 'Community & Analytics' },
  { id: 'reports', label: 'Reports & Analytics', section: 'Community & Analytics' },
];
