import { useState, useEffect, useCallback } from 'react';
import {
  ActivityLog,
  CrmDataset,
  Customer,
  Deal,
  DealStage,
  FeedbackEntry,
  Lead,
  LeadStatus,
  ServiceVisit,
  ShowroomUser,
  TestDrive,
  TestDriveStatus,
  Vehicle,
} from '../types/crm';
import { createSeedData } from '../data/seedData';
import { normalizePhone } from '../utils/formatters';

const STORAGE_KEY = 'driveiq_crm_dataset_v1';

function loadFromLocalStorage(): CrmDataset {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createSeedData();
    const parsed = JSON.parse(raw) as Partial<CrmDataset>;
    if (
      parsed &&
      Array.isArray(parsed.leads) &&
      Array.isArray(parsed.vehicles) &&
      Array.isArray(parsed.deals) &&
      Array.isArray(parsed.customers) &&
      Array.isArray(parsed.testDrives) &&
      Array.isArray(parsed.serviceVisits) &&
      Array.isArray(parsed.users)
    ) {
      return {
        users: parsed.users,
        vehicles: parsed.vehicles,
        leads: parsed.leads,
        customers: parsed.customers,
        testDrives: parsed.testDrives,
        deals: parsed.deals,
        serviceVisits: parsed.serviceVisits,
        activities: Array.isArray(parsed.activities) ? parsed.activities : [],
        feedbacks: Array.isArray(parsed.feedbacks) ? parsed.feedbacks : [],
      };
    }
  } catch {
    // Fallback cleanly if localStorage is unavailable or corrupted
  }
  return createSeedData();
}

function saveToLocalStorage(data: CrmDataset): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota or sandbox errors cleanly
  }
}

export interface UndoState {
  message: string;
  previousDataset: CrmDataset;
}

export function useCrmStore() {
  const [data, setData] = useState<CrmDataset>(() => loadFromLocalStorage());
  const [undoState, setUndoState] = useState<UndoState | null>(null);

  useEffect(() => {
    saveToLocalStorage(data);
  }, [data]);

  const resetDemoData = useCallback(() => {
    const fresh = createSeedData();
    setData(fresh);
    setUndoState(null);
    saveToLocalStorage(fresh);
  }, []);

  const dismissUndo = useCallback(() => setUndoState(null), []);

  const applyUndo = useCallback(() => {
    if (!undoState) return;
    setData(undoState.previousDataset);
    setUndoState(null);
  }, [undoState]);

  const addActivity = useCallback(
    (entry: Omit<ActivityLog, 'id' | 'createdAt'>) => {
      const next: ActivityLog = {
        ...entry,
        id: `act_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        createdAt: new Date().toISOString(),
      };
      setData((prev) => ({
        ...prev,
        activities: [next, ...prev.activities],
      }));
    },
    []
  );

  const addFeedback = useCallback(
    (entry: Omit<FeedbackEntry, 'id' | 'createdAt'>) => {
      const next: FeedbackEntry = {
        ...entry,
        id: `fb_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        createdAt: new Date().toISOString(),
      };
      setData((prev) => ({
        ...prev,
        feedbacks: [next, ...prev.feedbacks],
      }));
    },
    []
  );

  // Duplicate check across leads & customers by normalized phone
  const findPhoneDuplicates = useCallback(
    (rawPhone: string, excludeLeadId?: string, excludeCustomerId?: string) => {
      const norm = normalizePhone(rawPhone);
      if (norm.length < 10) return { leads: [] as Lead[], customers: [] as Customer[] };
      return {
        leads: data.leads.filter(
          (l) => l.id !== excludeLeadId && normalizePhone(l.phone) === norm
        ),
        customers: data.customers.filter(
          (c) => c.id !== excludeCustomerId && normalizePhone(c.phone) === norm
        ),
      };
    },
    [data.leads, data.customers]
  );

  // Lead CRUD
  const createLead = useCallback(
    (input: Omit<Lead, 'id' | 'createdAt' | 'updatedAt'>, actorName: string): Lead => {
      const now = new Date().toISOString();
      const created: Lead = {
        ...input,
        phone: normalizePhone(input.phone) || input.phone,
        id: `lead_${Date.now()}`,
        createdAt: now,
        updatedAt: now,
      };
      setData((prev) => ({
        ...prev,
        leads: [created, ...prev.leads],
        activities: [
          {
            id: `act_${Date.now()}`,
            recordType: 'lead',
            recordId: created.id,
            type: 'Note',
            summary: `Lead created with status "${created.status}".`,
            authorName: actorName,
            createdAt: now,
          },
          ...prev.activities,
        ],
      }));
      return created;
    },
    []
  );

  const updateLead = useCallback(
    (id: string, patch: Partial<Lead>, actorName?: string) => {
      const now = new Date().toISOString();
      setData((prev) => {
        const existing = prev.leads.find((l) => l.id === id);
        if (!existing) return prev;
        const nextLeads = prev.leads.map((l) =>
          l.id === id
            ? {
                ...l,
                ...patch,
                phone: patch.phone ? normalizePhone(patch.phone) || patch.phone : l.phone,
                updatedAt: now,
              }
            : l
        );
        const newActivities = [...prev.activities];
        if (patch.status && patch.status !== existing.status) {
          newActivities.unshift({
            id: `act_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
            recordType: 'lead',
            recordId: id,
            type: 'Status Change',
            summary: `Status updated from "${existing.status}" to "${patch.status}"${
              patch.lostReason ? ` (${patch.lostReason})` : ''
            }.`,
            authorName: actorName ?? 'System',
            createdAt: now,
          });
        }
        return { ...prev, leads: nextLeads, activities: newActivities };
      });
    },
    []
  );

  const deleteLeadWithUndo = useCallback(
    (id: string) => {
      setData((prev) => {
        const target = prev.leads.find((l) => l.id === id);
        if (!target) return prev;
        setUndoState({
          message: `Deleted lead ${target.firstName} ${target.lastName}`,
          previousDataset: prev,
        });
        return {
          ...prev,
          leads: prev.leads.filter((l) => l.id !== id),
        };
      });
    },
    []
  );

  const bulkChangeLeadOwner = useCallback((leadIds: string[], newOwnerId: string) => {
    const now = new Date().toISOString();
    setData((prev) => ({
      ...prev,
      leads: prev.leads.map((l) =>
        leadIds.includes(l.id) ? { ...l, ownerId: newOwnerId, updatedAt: now } : l
      ),
    }));
  }, []);

  const importLeadsBulk = useCallback((newLeads: Lead[]) => {
    setData((prev) => ({
      ...prev,
      leads: [...newLeads, ...prev.leads],
    }));
  }, []);

  // Convert Lead to Customer + Deal
  const convertLeadToDeal = useCallback(
    (leadId: string, actorName: string): { customer: Customer; deal: Deal } | null => {
      const lead = data.leads.find((l) => l.id === leadId);
      const vehicle = data.vehicles.find((v) => v.id === lead?.interestedModelId) ?? data.vehicles[0];
      if (!lead || !vehicle) return null;

      const now = new Date().toISOString();
      const normPhone = normalizePhone(lead.phone);
      const existingCustomer = data.customers.find(
        (c) => normalizePhone(c.phone) === normPhone
      );

      const customer: Customer =
        existingCustomer ?? {
          id: `cust_${Date.now()}`,
          firstName: lead.firstName,
          lastName: lead.lastName,
          phone: normPhone || lead.phone,
          email: lead.email,
          city: 'Mumbai',
          segment: vehicle.fuel === 'Electric' ? 'EV Enthusiast' : 'Family Upgrader',
          ownerId: lead.ownerId,
          notes: lead.notes,
          createdAt: now,
        };

      const deal: Deal = {
        id: `deal_${Date.now() + 1}`,
        title: `${customer.firstName} ${customer.lastName} — ${vehicle.name}`,
        leadId: lead.id,
        customerId: customer.id,
        vehicleId: vehicle.id,
        ownerId: lead.ownerId,
        stage: 'Quotation',
        exShowroomPrice: vehicle.exShowroomPrice,
        discountRequested: 0,
        discountStatus: 'None',
        finalValue: vehicle.exShowroomPrice,
        financeOpted: lead.financeNeeded,
        expectedCloseDate: new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10),
        createdAt: now,
        updatedAt: now,
      };

      setData((prev) => ({
        ...prev,
        customers: existingCustomer ? prev.customers : [customer, ...prev.customers],
        deals: [deal, ...prev.deals],
        leads: prev.leads.map((l) =>
          l.id === leadId ? { ...l, status: 'Qualified' as LeadStatus, updatedAt: now } : l
        ),
        activities: [
          {
            id: `act_${Date.now()}`,
            recordType: 'deal',
            recordId: deal.id,
            type: 'Note',
            summary: `Deal created from qualified lead ${lead.firstName} ${lead.lastName}.`,
            authorName: actorName,
            createdAt: now,
          },
          ...prev.activities,
        ],
      }));

      return { customer, deal };
    },
    [data.leads, data.vehicles, data.customers]
  );

  // Test Drive CRUD
  const createTestDrive = useCallback(
    (input: Omit<TestDrive, 'id' | 'createdAt'>): TestDrive => {
      const created: TestDrive = {
        ...input,
        id: `td_${Date.now()}`,
        createdAt: new Date().toISOString(),
      };
      setData((prev) => ({
        ...prev,
        testDrives: [created, ...prev.testDrives],
        leads: created.leadId
          ? prev.leads.map((l) =>
              l.id === created.leadId &&
              (l.status === 'New' || l.status === 'Contacted')
                ? { ...l, status: 'Test Drive Booked', updatedAt: new Date().toISOString() }
                : l
            )
          : prev.leads,
      }));
      return created;
    },
    []
  );

  const updateTestDrive = useCallback(
    (id: string, patch: Partial<TestDrive>) => {
      setData((prev) => ({
        ...prev,
        testDrives: prev.testDrives.map((td) =>
          td.id === id ? { ...td, ...patch } : td
        ),
      }));
    },
    []
  );

  const updateTestDriveStatus = useCallback(
    (id: string, status: TestDriveStatus, feedbackRating?: number, feedbackNotes?: string) => {
      setData((prev) => ({
        ...prev,
        testDrives: prev.testDrives.map((td) =>
          td.id === id
            ? {
                ...td,
                status,
                feedbackRating: feedbackRating ?? td.feedbackRating,
                feedbackNotes: feedbackNotes ?? td.feedbackNotes,
              }
            : td
        ),
      }));
    },
    []
  );

  // Deal CRUD + Discount Approvals
  const createDeal = useCallback(
    (input: Omit<Deal, 'id' | 'createdAt' | 'updatedAt'>, actorName: string): Deal => {
      const now = new Date().toISOString();
      const created: Deal = {
        ...input,
        id: `deal_${Date.now()}`,
        createdAt: now,
        updatedAt: now,
      };
      setData((prev) => ({
        ...prev,
        deals: [created, ...prev.deals],
        activities: [
          {
            id: `act_${Date.now()}`,
            recordType: 'deal',
            recordId: created.id,
            type: 'Note',
            summary: `Deal opened at stage "${created.stage}".`,
            authorName: actorName,
            createdAt: now,
          },
          ...prev.activities,
        ],
      }));
      return created;
    },
    []
  );

  const updateDeal = useCallback(
    (id: string, patch: Partial<Deal>, actorName?: string) => {
      const now = new Date().toISOString();
      setData((prev) => {
        const existing = prev.deals.find((d) => d.id === id);
        if (!existing) return prev;
        const nextDeals = prev.deals.map((d) =>
          d.id === id ? { ...d, ...patch, updatedAt: now } : d
        );

        // Adjust vehicle stock when moving to Delivered from non-Delivered (and vice-versa)
        let nextVehicles = prev.vehicles;
        if (patch.stage && patch.stage !== existing.stage) {
          if (patch.stage === 'Delivered' && existing.stage !== 'Delivered') {
            nextVehicles = prev.vehicles.map((v) =>
              v.id === existing.vehicleId ? { ...v, stock: Math.max(0, v.stock - 1) } : v
            );
          } else if (existing.stage === 'Delivered' && patch.stage !== 'Delivered') {
            nextVehicles = prev.vehicles.map((v) =>
              v.id === existing.vehicleId ? { ...v, stock: v.stock + 1 } : v
            );
          }
        }

        const nextActivities = [...prev.activities];
        if (patch.stage && patch.stage !== existing.stage) {
          nextActivities.unshift({
            id: `act_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
            recordType: 'deal',
            recordId: id,
            type: 'Status Change',
            summary: `Deal moved from "${existing.stage}" to "${patch.stage}"${
              patch.lostReason ? ` (${patch.lostReason})` : ''
            }.`,
            authorName: actorName ?? 'System',
            createdAt: now,
          });
        }

        return {
          ...prev,
          deals: nextDeals,
          vehicles: nextVehicles,
          activities: nextActivities,
        };
      });
    },
    []
  );

  const reviewDealDiscount = useCallback(
    (dealId: string, decision: 'Approved' | 'Rejected', reviewerName: string) => {
      const now = new Date().toISOString();
      setData((prev) => {
        const deal = prev.deals.find((d) => d.id === dealId);
        if (!deal) return prev;
        const finalValue =
          decision === 'Approved'
            ? Math.max(0, deal.exShowroomPrice - deal.discountRequested)
            : deal.exShowroomPrice;
        return {
          ...prev,
          deals: prev.deals.map((d) =>
            d.id === dealId
              ? {
                  ...d,
                  discountStatus: decision,
                  discountReviewedBy: reviewerName,
                  finalValue,
                  updatedAt: now,
                }
              : d
          ),
          activities: [
            {
              id: `act_${Date.now()}`,
              recordType: 'deal',
              recordId: dealId,
              type: 'Discount Approval',
              summary: `Discount of Rs. ${deal.discountRequested.toLocaleString('en-IN')} ${decision.toLowerCase()} by ${reviewerName}.`,
              authorName: reviewerName,
              createdAt: now,
            },
            ...prev.activities,
          ],
        };
      });
    },
    []
  );

  const bulkChangeDealOwner = useCallback((dealIds: string[], newOwnerId: string) => {
    const now = new Date().toISOString();
    setData((prev) => ({
      ...prev,
      deals: prev.deals.map((d) =>
        dealIds.includes(d.id) ? { ...d, ownerId: newOwnerId, updatedAt: now } : d
      ),
    }));
  }, []);

  const deleteDealWithUndo = useCallback((id: string) => {
    setData((prev) => {
      const target = prev.deals.find((d) => d.id === id);
      if (!target) return prev;
      setUndoState({
        message: `Deleted deal ${target.title}`,
        previousDataset: prev,
      });
      return {
        ...prev,
        deals: prev.deals.filter((d) => d.id !== id),
      };
    });
  }, []);

  // Customers & Service Visits
  const createCustomer = useCallback((input: Omit<Customer, 'id' | 'createdAt'>): Customer => {
    const created: Customer = {
      ...input,
      phone: normalizePhone(input.phone) || input.phone,
      id: `cust_${Date.now()}`,
      createdAt: new Date().toISOString(),
    };
    setData((prev) => ({
      ...prev,
      customers: [created, ...prev.customers],
    }));
    return created;
  }, []);

  const updateCustomer = useCallback((id: string, patch: Partial<Customer>) => {
    setData((prev) => ({
      ...prev,
      customers: prev.customers.map((c) => (c.id === id ? { ...c, ...patch } : c)),
    }));
  }, []);

  const createServiceVisit = useCallback((input: Omit<ServiceVisit, 'id'>): ServiceVisit => {
    const created: ServiceVisit = {
      ...input,
      id: `srv_${Date.now()}`,
    };
    setData((prev) => ({
      ...prev,
      serviceVisits: [created, ...prev.serviceVisits],
    }));
    return created;
  }, []);

  const updateServiceVisit = useCallback((id: string, patch: Partial<ServiceVisit>) => {
    setData((prev) => ({
      ...prev,
      serviceVisits: prev.serviceVisits.map((s) => (s.id === id ? { ...s, ...patch } : s)),
    }));
  }, []);

  // Vehicles & Users (Admin only in UI)
  const updateVehicle = useCallback((id: string, patch: Partial<Vehicle>) => {
    setData((prev) => ({
      ...prev,
      vehicles: prev.vehicles.map((v) => (v.id === id ? { ...v, ...patch } : v)),
    }));
  }, []);

  const createVehicle = useCallback((input: Omit<Vehicle, 'id'>): Vehicle => {
    const created: Vehicle = {
      ...input,
      id: `veh_${Date.now()}`,
    };
    setData((prev) => ({
      ...prev,
      vehicles: [...prev.vehicles, created],
    }));
    return created;
  }, []);

  const updateShowroomUser = useCallback((id: string, patch: Partial<ShowroomUser>) => {
    setData((prev) => ({
      ...prev,
      users: prev.users.map((u) => (u.id === id ? { ...u, ...patch } : u)),
    }));
  }, []);

  const createShowroomUser = useCallback((input: Omit<ShowroomUser, 'id'>): ShowroomUser => {
    const created: ShowroomUser = {
      ...input,
      id: `usr_${Date.now()}`,
    };
    setData((prev) => ({
      ...prev,
      users: [...prev.users, created],
    }));
    return created;
  }, []);

  return {
    data,
    undoState,
    dismissUndo,
    applyUndo,
    resetDemoData,
    addActivity,
    addFeedback,
    findPhoneDuplicates,
    createLead,
    updateLead,
    deleteLeadWithUndo,
    bulkChangeLeadOwner,
    importLeadsBulk,
    convertLeadToDeal,
    createTestDrive,
    updateTestDrive,
    updateTestDriveStatus,
    createDeal,
    updateDeal,
    reviewDealDiscount,
    bulkChangeDealOwner,
    deleteDealWithUndo,
    createCustomer,
    updateCustomer,
    createServiceVisit,
    updateServiceVisit,
    updateVehicle,
    createVehicle,
    updateShowroomUser,
    createShowroomUser,
  };
}

export type CrmStore = ReturnType<typeof useCrmStore>;
