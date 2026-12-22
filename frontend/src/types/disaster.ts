export type UserRole =
  | 'government'
  | 'ngo'
  | 'citizen'
  | 'funding';

export type PageId =
  | 'auth'
  | 'dashboard'
  | 'disasters'
  | 'villages'
  | 'ground-reports'
  | 'relief-centres'
  | 'roads'
  | 'resources'
  | 'families'
  | 'ngos'
  | 'volunteers'
  | 'citizen-portal'
  | 'reports';

export interface UserAccount {
  id: string;
  fullName: string;
  email: string;
  role: UserRole;
  volunteerActive?: boolean;
  organization: string;
  jurisdiction: string;
  badgeNumber?: string;
}

export type DisasterType = 'Flood' | 'Cyclone' | 'Landslide' | 'Earthquake' | 'Heatwave';
export type SeverityLevel = 'Critical' | 'High' | 'Moderate' | 'Low';
export type DisasterStatus = 'Active' | 'Escalating' | 'Contained' | 'Monitoring';

export interface DisasterEvent {
  id: string;
  code: string;
  title: string;
  type: DisasterType;
  district: string;
  region: string;
  severity: SeverityLevel;
  status: DisasterStatus;
  affectedPopulation: number;
  villagesImpacted: number;
  windOrWaterMetric: string;
  coordinates: { x: number; y: number; lat: number; lng: number };
  reportedAt: string;
  updatedAt: string;
}

export type AccessStatus = 'Accessible' | 'Restricted' | 'Cut Off';

export interface Village {
  id: string;
  name: string;
  district: string;
  population: number;
  affectedCount: number;
  severity: SeverityLevel;
  damageScore: number; // 1-100 assessment index
  accessStatus: AccessStatus;
  evacuationProgress: number; // percentage
  priorityNeeds: string[];
  assignedCentreId: string;
  coordinates: { x: number; y: number; lat?: number; lng?: number };
  lastAssessed: string;
}

export type CentreCategory = 'Permanent' | 'Temporary';
export type CentreStatus = 'Operational' | 'Near Capacity' | 'Full' | 'Standby';

export interface ReliefCentre {
  id: string;
  name: string;
  category: CentreCategory;
  facilityType: string;
  district: string;
  capacity: number;
  occupied: number;
  status: CentreStatus;
  facilities: string[];
  coordinatorName: string;
  contactPhone: string;
  foodDaysRemaining: number;
  waterLitres: number;
  coordinates: { x: number; y: number; lat?: number; lng?: number };
}

export type RoadStatus = 'Open' | 'Restricted' | 'Blocked';

export interface RoadRoute {
  id: string;
  corridorName: string;
  fromLocation: string;
  toLocation: string;
  district: string;
  distanceKm: number;
  status: RoadStatus;
  hazardNote: string;
  vehicleClass: string;
  estimatedClearanceHours: number | null;
  fromCoords: { x: number; y: number; lat?: number; lng?: number };
  toCoords: { x: number; y: number; lat?: number; lng?: number };
  lastInspected: string;
}

export type ResourceCategory = 'Food' | 'Water' | 'Medical' | 'Shelter' | 'Rescue';

export interface ResourceItem {
  id: string;
  sku: string;
  name: string;
  category: ResourceCategory;
  warehouse: string;
  availableQty: number;
  allocatedQty: number;
  unit: string;
  reorderThreshold: number;
  unitCostUsd: number;
  lastRestocked: string;
}

export interface AllocationOrder {
  id: string;
  resourceId: string;
  resourceName: string;
  quantity: number;
  unit: string;
  destinationType: 'Relief Centre' | 'Village';
  destinationName: string;
  priority: SeverityLevel;
  status: 'Dispatched' | 'In Transit' | 'Delivered' | 'Pending Approval';
  requestedBy: string;
  createdAt: string;
}

export interface FamilyRecord {
  id: string;
  qrCode: string;
  headName: string;
  phone: string;
  villageName: string;
  memberCount: number;
  vulnerableMembers: number; // children, elderly, medical needs
  reliefCentreId: string;
  reliefCentreName: string;
  verificationStatus: 'Verified' | 'Pending Check-In' | 'Ration Issued';
  registeredAt: string;
}

export type NGOVerificationStatus =
  | 'Accredited'
  | 'Under Review'
  | 'Rejected';

export interface NGOOrganization {
  id: string;
  name: string;
  focusArea: string;
  registrationId: string;
  assignedDistrict: string;
  activePersonnel: number;
  committedValueUsd: number;
  deliveredValueUsd: number;
  supplyItemsSummary: string;
  verificationStatus: NGOVerificationStatus;
  contactEmail: string;

  // Additional NGO registration details
  contactPhone?: string;
  address?: string;
  registrationDate?: string;

  // Resource availability
  availableFood?: number;
  availableWater?: number;
  availableMedicalKits?: number;
  availableBlankets?: number;
}
export interface VolunteerProfile {
  id: string;
  fullName: string;
  skillSet: string;
  district: string;
  assignedLocation: string;
  shiftWindow: string;
  status: 'Deployed' | 'Available' | 'Off Duty';
  hoursLogged: number;
  phone: string;
}

export interface CitizenReport {
  id: string;
  reporterName: string;
  villageOrArea: string;
  disasterType: DisasterType;
  urgency: SeverityLevel;
  description: string;
  status: 'Submitted' | 'Verified' | 'Response Dispatched' | 'Resolved';
  submittedAt: string;
}

export interface DonationRecord {
  id: string;
  donorName: string;
  donorType: 'Individual' | 'Corporate' | 'Foundation';
  contributionType: 'Monetary Fund' | 'Supply Kit';
  amountUsd: number;
  supplyDescription?: string;
  allocatedFundTarget: string;
  status: 'Cleared' | 'Allocated' | 'Pending';
  donatedAt: string;
}

export interface NotificationAlert {
  id: string;
  title: string;
  message: string;
  severity: 'Critical' | 'Warning' | 'Info';
  timestamp: string;
  targetPage: PageId;
  read: boolean;
}
