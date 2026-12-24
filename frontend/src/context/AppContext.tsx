import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { ROLE_CONFIGS } from '../config/roles';
import {
  INITIAL_ALLOCATIONS,
  INITIAL_CITIZEN_REPORTS,
  INITIAL_DISASTERS,
  INITIAL_DONATIONS,
  INITIAL_FAMILIES,
  INITIAL_NGOS,
  INITIAL_NOTIFICATIONS,
  INITIAL_RELIEF_CENTRES,
  INITIAL_RESOURCES,
  INITIAL_ROADS,
  INITIAL_VILLAGES,
  INITIAL_VOLUNTEERS,
} from '../data/mockData';
import { authService } from '../services/authService';
import {
  liveApi,
  isAuthorizationError,
} from '../services/liveApi';
import { mapDisasterData } from '../services/dataMapper';
import type { LiveDisasterData } from '../services/dataMapper';
import type { SupabaseDisasterData } from '../types/supabase';
import { supabase } from '../services/supabaseClient';
import { flaskApi } from '../services/api';
import {
  AllocationOrder,
  CitizenReport,
  DisasterEvent,
  DonationRecord,
  FamilyRecord,
  NGOOrganization,
  NotificationAlert,
  PageId,
  ReliefCentre,
  ResourceItem,
  RoadRoute,
  RoadStatus,
  SeverityLevel,
  UserAccount,
  Village,
  VolunteerProfile,
} from '../types/disaster';

interface AppContextValue {
  user: UserAccount | null;
  activePage: PageId;
  setActivePage: (page: PageId) => void;
  loginGovernment: (email: string, password: string) => Promise<void>;
  loginCitizen: (email: string, password: string) => Promise<void>;
  authLoading: boolean;
  liveDashboardData: LiveDisasterData | null;
  liveDashboardLoading: boolean;
  liveDashboardRefreshing: boolean;
  liveDashboardLastUpdated: string | null;
  liveDashboardError: string | null;
  refreshLiveDashboard: () => void;
  toggleVolunteerMode: (active?: boolean) => void;
  logout: () => void;
  disasters: DisasterEvent[];
  addDisaster: (event: Omit<DisasterEvent, 'id' | 'code' | 'updatedAt'>) => void;
  villages: Village[];
  updateVillageAssessment: (
    id: string,
    patch: Pick<Village, 'severity' | 'damageScore' | 'accessStatus' | 'evacuationProgress'>
  ) => void;
  reliefCentres: ReliefCentre[];
  addReliefCentre: (centre: Omit<ReliefCentre, 'id'>) => void;
  roads: RoadRoute[];
  updateRoadStatus: (
    id: string,
    status: RoadStatus,
    hazardNote: string,
    estimatedClearanceHours: number | null
  ) => void;
  resources: ResourceItem[];
  allocations: AllocationOrder[];
  allocateResource: (order: {
    resourceId: string;
    quantity: number;
    destinationType: 'Relief Centre' | 'Village';
    destinationName: string;
    priority: SeverityLevel;
  }) => void;
  families: FamilyRecord[];
  registerFamily: (
    payload: Omit<FamilyRecord, 'id' | 'qrCode' | 'registeredAt' | 'verificationStatus'>
  ) => FamilyRecord;
  updateFamilyStatus: (id: string, status: FamilyRecord['verificationStatus']) => void;
  ngos: NGOOrganization[];
  logNgoContribution: (ngoId: string, valueUsd: number, summary: string) => void;
  registerNgo: (ngo: Omit<NGOOrganization, 'id'>) => void;
  updateNgoStatus: (
  id: string,
  status: NGOOrganization['verificationStatus']
) => void;
updateNgo: (id: string, updatedData: Partial<NGOOrganization>) => void;
  
  volunteers: VolunteerProfile[];
  addOrUpdateVolunteer: (volunteer: Omit<VolunteerProfile, 'id'>) => void;
  updateVolunteer: (id: string, updatedData: Partial<VolunteerProfile>) => void;
  deleteVolunteer: (id: string) => void;
  
  updateVolunteerStatus: (
    id: string,
    status: VolunteerProfile['status'],
    assignedLocation?: string
  ) => void;
  citizenReports: CitizenReport[];
  submitCitizenReport: (
    report: Omit<CitizenReport, 'id' | 'status' | 'submittedAt'>
  ) => void;
  updateCitizenReportStatus: (id: string, status: CitizenReport['status']) => void;
  donations: DonationRecord[];
  submitDonation: (donation: Omit<DonationRecord, 'id' | 'status' | 'donatedAt'>) => void;
  notifications: NotificationAlert[];
  unreadCount: number;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
}

const AppContext = createContext<AppContextValue | undefined>(undefined);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UserAccount | null>(null);
  const [activePage, setActivePageState] = useState<PageId>('auth');

  const [disasters, setDisasters] = useState<DisasterEvent[]>(INITIAL_DISASTERS);
  const [villages, setVillages] = useState<Village[]>(INITIAL_VILLAGES);
  const [reliefCentres, setReliefCentres] = useState<ReliefCentre[]>(INITIAL_RELIEF_CENTRES);
  const [roads, setRoads] = useState<RoadRoute[]>(INITIAL_ROADS);
  const [resources, setResources] = useState<ResourceItem[]>(INITIAL_RESOURCES);
  const [allocations, setAllocations] = useState<AllocationOrder[]>(INITIAL_ALLOCATIONS);
  const [families, setFamilies] = useState<FamilyRecord[]>(INITIAL_FAMILIES);
  const [ngos, setNgos] = useState<NGOOrganization[]>(INITIAL_NGOS);
  const [volunteers, setVolunteers] = useState<VolunteerProfile[]>(INITIAL_VOLUNTEERS);
  const [citizenReports, setCitizenReports] = useState<CitizenReport[]>(INITIAL_CITIZEN_REPORTS);
  const [donations, setDonations] = useState<DonationRecord[]>(INITIAL_DONATIONS);
  const [notifications, setNotifications] = useState<NotificationAlert[]>(INITIAL_NOTIFICATIONS);

  const pushNotification = (
    title: string,
    message: string,
    severity: NotificationAlert['severity'],
    targetPage: PageId
  ) => {
    const newAlert: NotificationAlert = {
      id: `not-${Date.now()}`,
      title,
      message,
      severity,
      timestamp: 'Just now',
      targetPage,
      read: false,
    };
    setNotifications((prev) => [newAlert, ...prev]);
  };

  const setActivePage = (page: PageId) => {
    if (!user && page !== 'auth') {
      setActivePageState('auth');
      return;
    }
    setActivePageState(page);
  };

  const [authLoading, setAuthLoading] = useState(true);
  const authVersion = useRef(0);

  const [liveDashboardState, setLiveDashboardState] = useState<{
    ownerId: string;
    data: LiveDisasterData | null;
    lastUpdated: string | null;
    loading: boolean;
    error: string | null;
  } | null>(null);

  const [dashboardRefresh, setDashboardRefresh] = useState(0);

  const refreshLiveDashboard = () => {
    setDashboardRefresh(previous => previous + 1);
  };

  const dashboardOwnerId =
    user?.role === 'government' ? user.id : null;

  useEffect(() => {
    let cancelled = false;

    if (!dashboardOwnerId) {
      setLiveDashboardState(null);
      return;
    }

    const ownerId = dashboardOwnerId;
    const version = authVersion.current;

    setLiveDashboardState(previous => ({
      ownerId,
      data: previous?.ownerId === ownerId
        ? previous.data
        : null,
      lastUpdated: previous?.ownerId === ownerId
        ? previous.lastUpdated
        : null,
      loading: true,
      error: null,
    }));

    const loadDashboard = async () => {
      try {
        const response = await liveApi.disasters.getAllData();

        if (
          !response ||
          typeof response !== 'object'
        ) {
          throw new Error('Invalid dashboard API response.');
        }

        const payload = response as {
          status?: string;
          data?: SupabaseDisasterData;
        };

        if (
          payload.status !== 'success' ||
          !payload.data
        ) {
          throw new Error('Dashboard data unavailable.');
        }

        const data = payload.data;

        const collections = [
          data.disasters,
          data.affected_villages,
          data.relief_centres,
          data.roads,
          data.inventory,
        ];

        if (!collections.every(collection =>
          Array.isArray(collection) &&
          collection.every(record =>
            record &&
            typeof record === 'object' &&
            typeof record.id === 'string'
          )
        )) {
          throw new Error('Invalid dashboard records.');
        }

        const mapped = mapDisasterData(data);

        if (cancelled || version !== authVersion.current) return;

        setLiveDashboardState({
          ownerId,
          data: mapped,
          lastUpdated: new Date().toISOString(),
          loading: false,
          error: null,
        });

        console.info('[Live Dashboard] Records loaded:', {
          disasters: mapped.disasters.length,
          villages: mapped.villages.length,
          reliefCentres: mapped.reliefCentres.length,
          roads: mapped.roads.length,
          inventory: mapped.resources.length,
        });

      } catch (error) {
        if (cancelled || version !== authVersion.current) return;

        const authorizationFailed =
          isAuthorizationError(error);

        setLiveDashboardState(previous => ({
          ownerId,
          data:
            !authorizationFailed &&
            previous?.ownerId === ownerId
              ? previous.data
              : null,
          lastUpdated:
            !authorizationFailed &&
            previous?.ownerId === ownerId
              ? previous.lastUpdated
              : null,
          loading: false,
          error: error instanceof Error
            ? error.message
            : 'Unable to load dashboard data.',
        }));
      }
    };

    void loadDashboard();

    return () => {
      cancelled = true;
    };
  }, [dashboardOwnerId, dashboardRefresh]);

  const currentDashboard =
    dashboardOwnerId &&
    liveDashboardState?.ownerId === dashboardOwnerId
      ? liveDashboardState
      : null;

  const liveDashboardData = currentDashboard?.data ?? null;

  const liveDashboardLoading = Boolean(
    dashboardOwnerId && (currentDashboard?.loading ?? true)
  );

  const liveDashboardError =
    currentDashboard?.error ?? null;

  const liveDashboardRefreshing = Boolean(
    currentDashboard?.data &&
    currentDashboard.loading
  );

  const liveDashboardLastUpdated =
    currentDashboard?.lastUpdated ?? null;

  useEffect(() => {
    if (!dashboardOwnerId || liveDashboardLoading) return;

    const interval = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        setDashboardRefresh(previous => previous + 1);
      }
    }, 30000);

    return () => window.clearInterval(interval);
  }, [dashboardOwnerId, liveDashboardLoading]);


  useEffect(() => {
    let mounted = true;
    const version = authVersion.current;
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_OUT') {
        authVersion.current++;
        setLiveDashboardState(null);
        setUser(null);
        setActivePageState('auth');
        setAuthLoading(false);
      }
    });
    authService.restoreSession().then((restored) => {
      if (!mounted || version !== authVersion.current) return;
      setUser(restored);
      setActivePageState(
        restored
          ? restored.role === 'citizen'
            ? 'citizen-portal'
            : 'dashboard'
          : 'auth'
      );
    }).catch(() => {
      if (mounted && version === authVersion.current) setUser(null);
    }).finally(() => {
      if (mounted && version === authVersion.current) setAuthLoading(false);
    });
    return () => { mounted = false; subscription.unsubscribe(); };
  }, []);

  const loginGovernment = async (email: string, password: string) => {
    const version = ++authVersion.current;
    const verified = await authService.loginGovernment(email, password);
    if (version !== authVersion.current) return;
    setUser(verified);
    setActivePageState('dashboard');
  };

  const loginCitizen = async (email: string, password: string) => {
    const version = ++authVersion.current;
    const verified = await authService.loginCitizen(email, password);
    if (version !== authVersion.current) return;
    setUser(verified);
    setActivePageState('citizen-portal');
  };

  // Volunteer mode is deferred for the current demonstration.
  const toggleVolunteerMode = (_active?: boolean) => {
    return;
  };

  const logout = () => {
    authVersion.current++;
    setLiveDashboardState(null);
    setUser(null);
    setActivePageState('auth');
    setAuthLoading(true);
    void authService.logout().catch(() => {
      window.alert('Sign out failed. Please retry before closing this browser.');
    }).finally(() => setAuthLoading(false));
  };

  const addDisaster = (event: Omit<DisasterEvent, 'id' | 'code' | 'updatedAt'>) => {
    const created: DisasterEvent = {
      ...event,
      id: `dis-${Date.now()}`,
      code: `EVT-2026-${event.type.slice(0, 2).toUpperCase()}${Math.floor(10 + Math.random() * 89)}`,
      updatedAt: 'Just now',
    };
    flaskApi.disasters.create(created, () => created).then((res) => {
      setDisasters((prev) => [res, ...prev]);
      pushNotification(
        `New ${res.type} Event Logged`,
        `${res.title} (${res.district}) marked ${res.severity} severity.`,
        res.severity === 'Critical' ? 'Critical' : 'Warning',
        'disasters'
      );
    });
  };

  const updateVillageAssessment = (
    id: string,
    patch: Pick<Village, 'severity' | 'damageScore' | 'accessStatus' | 'evacuationProgress'>
  ) => {
    setVillages((prev) =>
      prev.map((v) =>
        v.id === id
          ? {
              ...v,
              ...patch,
              lastAssessed: new Date().toISOString().slice(0, 16).replace('T', ' '),
            }
          : v
      )
    );
    const target = villages.find((v) => v.id === id);
    if (target) {
      flaskApi.villages.updateAssessment(id, patch, () => ({ ...target, ...patch }));
      pushNotification(
        `Village Assessment Updated`,
        `${target.name} updated to ${patch.severity} severity (${patch.accessStatus}).`,
        patch.severity === 'Critical' ? 'Critical' : 'Info',
        'villages'
      );
    }
  };

  const addReliefCentre = (centre: Omit<ReliefCentre, 'id'>) => {
    const created: ReliefCentre = { ...centre, id: `rc-${Date.now()}` };
    flaskApi.reliefCentres.create(created, () => created).then((res) => {
      setReliefCentres((prev) => [res, ...prev]);
      pushNotification(
        `${res.category} Relief Centre Activated`,
        `${res.name} (${res.district}) opened with capacity ${res.capacity}.`,
        'Info',
        'relief-centres'
      );
    });
  };

  const updateRoadStatus = (
    id: string,
    status: RoadStatus,
    hazardNote: string,
    estimatedClearanceHours: number | null
  ) => {
    setRoads((prev) =>
      prev.map((r) =>
        r.id === id
          ? {
              ...r,
              status,
              hazardNote,
              estimatedClearanceHours,
              lastInspected: 'Just now',
            }
          : r
      )
    );
    const road = roads.find((r) => r.id === id);
    if (road) {
      flaskApi.roads.updateStatus(
        id,
        { status, hazardNote, estimatedClearanceHours },
        () => ({ ...road, status, hazardNote, estimatedClearanceHours })
      );
      pushNotification(
        `Route Status: ${status}`,
        `${road.corridorName} updated — ${hazardNote}`,
        status === 'Blocked' ? 'Critical' : status === 'Restricted' ? 'Warning' : 'Info',
        'roads'
      );
    }
  };

  const allocateResource = (order: {
    resourceId: string;
    quantity: number;
    destinationType: 'Relief Centre' | 'Village';
    destinationName: string;
    priority: SeverityLevel;
  }) => {
    const item = resources.find((r) => r.id === order.resourceId);
    if (!item || order.quantity <= 0) return;
    const qty = Math.min(order.quantity, item.availableQty);

    const newOrder: AllocationOrder = {
      id: `alc-${Date.now()}`,
      resourceId: item.id,
      resourceName: item.name,
      quantity: qty,
      unit: item.unit,
      destinationType: order.destinationType,
      destinationName: order.destinationName,
      priority: order.priority,
      status: 'Dispatched',
      requestedBy: user?.fullName || 'Operations Control',
      createdAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
    };

    flaskApi.resources.allocate(newOrder, () => newOrder).then((savedOrder) => {
      setResources((prev) =>
        prev.map((r) =>
          r.id === item.id
            ? {
                ...r,
                availableQty: Math.max(0, r.availableQty - qty),
                allocatedQty: r.allocatedQty + qty,
              }
            : r
        )
      );
      setAllocations((prev) => [savedOrder, ...prev]);
      pushNotification(
        `Resource Dispatch Confirmed`,
        `${qty.toLocaleString()} ${item.unit} of ${item.name} dispatched to ${order.destinationName}.`,
        'Info',
        'resources'
      );
    });
  };

  const registerFamily = (
    payload: Omit<FamilyRecord, 'id' | 'qrCode' | 'registeredAt' | 'verificationStatus'>
  ): FamilyRecord => {
    const code = `NDMS-FAM-${Math.floor(10000 + Math.random() * 89999)}`;
    const record: FamilyRecord = {
      ...payload,
      id: `fam-${Date.now()}`,
      qrCode: code,
      verificationStatus: 'Pending Check-In',
      registeredAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
    };
    flaskApi.families.register(record, () => record);
    setFamilies((prev) => [record, ...prev]);
    pushNotification(
      'Family QR Pass Generated',
      `${record.headName} (${record.memberCount} members) assigned QR ${record.qrCode}.`,
      'Info',
      'families'
    );
    return record;
  };

  const updateFamilyStatus = (id: string, status: FamilyRecord['verificationStatus']) => {
    setFamilies((prev) =>
      prev.map((f) => (f.id === id ? { ...f, verificationStatus: status } : f))
    );
  };

  const logNgoContribution = (ngoId: string, valueUsd: number, summary: string) => {
    setNgos((prev) =>
      prev.map((n) =>
        n.id === ngoId
          ? {
              ...n,
              deliveredValueUsd: n.deliveredValueUsd + valueUsd,
              supplyItemsSummary: summary ? `${summary} · ${n.supplyItemsSummary}` : n.supplyItemsSummary,
            }
          : n
      )
    );
    const org = ngos.find((n) => n.id === ngoId);
    if (org) {
      flaskApi.ngos.contribute({ id: ngoId, deliveredValueUsd: valueUsd }, () => org);
      pushNotification(
        'NGO Contribution Recorded',
        `${org.name} logged $${valueUsd.toLocaleString()} in aid (${summary}).`,
        'Info',
        'ngos'
      );
    }
  };

  const registerNgo = (ngo: Omit<NGOOrganization, 'id'>) => {

    const created: NGOOrganization = { ...ngo, id: `ngo-${Date.now()}` };
    setNgos((prev) => [created, ...prev]);
  };
  const updateNgoStatus = (
  id: string,
  status: NGOOrganization['verificationStatus']
) => {
  setNgos((prev) =>
    prev.map((ngo) =>
      ngo.id === id
        ? { ...ngo, verificationStatus: status }
        : ngo
    )
  );
};
const updateNgo = (
  id: string,
  updatedData: Partial<NGOOrganization>
) => {
  setNgos((prev) =>
    prev.map((ngo) =>
      ngo.id === id
        ? { ...ngo, ...updatedData }
        : ngo
    )
  );
};

  const addOrUpdateVolunteer = (volunteer: Omit<VolunteerProfile, 'id'>) => {
    const created: VolunteerProfile = { ...volunteer, id: `vol-${Date.now()}` };
    flaskApi.volunteers.createOrAssign(created, () => created).then((res) => {
      setVolunteers((prev) => [res, ...prev]);
      pushNotification(
        'Volunteer Registered',
        `${res.fullName} (${res.skillSet}) assigned to ${res.assignedLocation}.`,
        'Info',
        'volunteers'
      );
    });
  };
  const updateVolunteer = (
  id: string,
  updatedData: Partial<VolunteerProfile>
) => {
  setVolunteers((prev) =>
    prev.map((volunteer) =>
      volunteer.id === id
        ? { ...volunteer, ...updatedData }
        : volunteer
    )
  );
};
const deleteVolunteer = (id: string) => {
  setVolunteers((prev) =>
    prev.filter((volunteer) => volunteer.id !== id)
  );
};

  const updateVolunteerStatus = (
    id: string,
    status: VolunteerProfile['status'],
    assignedLocation?: string
  ) => {
    setVolunteers((prev) =>
      prev.map((v) =>
        v.id === id
          ? {
              ...v,
              status,
              assignedLocation: assignedLocation || v.assignedLocation,
            }
          : v
      )
    );
  };

  const submitCitizenReport = (
    report: Omit<CitizenReport, 'id' | 'status' | 'submittedAt'>
  ) => {
    const created: CitizenReport = {
      ...report,
      id: `rep-${Date.now()}`,
      status: 'Submitted',
      submittedAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
    };
    flaskApi.citizen.submitReport(created, () => created).then((res) => {
      setCitizenReports((prev) => [res, ...prev]);
      pushNotification(
        `Citizen Report: ${res.disasterType}`,
        `New ${res.urgency} report from ${res.villageOrArea}.`,
        res.urgency === 'Critical' ? 'Critical' : 'Warning',
        'citizen-portal'
      );
    });
  };

  const updateCitizenReportStatus = (id: string, status: CitizenReport['status']) => {
    setCitizenReports((prev) =>
      prev.map((r) => (r.id === id ? { ...r, status } : r))
    );
  };

  const submitDonation = (
    donation: Omit<DonationRecord, 'id' | 'status' | 'donatedAt'>
  ) => {
    const created: DonationRecord = {
      ...donation,
      id: `don-${Date.now()}`,
      status: 'Cleared',
      donatedAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
    };
    flaskApi.citizen.submitDonation(created, () => created).then((res) => {
      setDonations((prev) => [res, ...prev]);
      pushNotification(
        'Contribution Received',
        `${res.donorName} contributed $${res.amountUsd.toLocaleString()} toward ${res.allocatedFundTarget}.`,
        'Info',
        'citizen-portal'
      );
    });
  };

  const markNotificationRead = (id: string) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, read: true } : n))
    );
  };

  const markAllNotificationsRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  );

  return (
    <AppContext.Provider
      value={{
        user,
        activePage,
        setActivePage,
        loginGovernment,
        loginCitizen,
        authLoading,
        liveDashboardData,
        liveDashboardLoading,
        liveDashboardRefreshing,
        liveDashboardLastUpdated,
        liveDashboardError,
        refreshLiveDashboard,
        toggleVolunteerMode,
        logout,
        disasters,
        addDisaster,
        villages,
        updateVillageAssessment,
        reliefCentres,
        addReliefCentre,
        roads,
        updateRoadStatus,
        resources,
        allocations,
        allocateResource,
        families,
        registerFamily,
        updateFamilyStatus,
        ngos,
        logNgoContribution,
        registerNgo,
        updateNgoStatus,
        updateNgo,
    
        volunteers,
        addOrUpdateVolunteer,
        updateVolunteer,
        deleteVolunteer,
        updateVolunteerStatus,
        citizenReports,
        submitCitizenReport,
        updateCitizenReportStatus,
        donations,
        submitDonation,
        notifications,
        unreadCount,
        markNotificationRead,
        markAllNotificationsRead,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}