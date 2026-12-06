export type UserRole =
  | 'Sales Executive'
  | 'Showroom Manager'
  | 'Customer Relations'
  | 'Admin';

export interface ShowroomUser {
  id: string;
  name: string;
  role: UserRole;
  email: string;
  phone: string;
  active: boolean;
  monthlyTarget: number;
}

export type FuelType = 'Petrol' | 'Diesel' | 'CNG' | 'Electric';

export interface Vehicle {
  id: string;
  name: string;
  bodyType: 'Hatchback' | 'Sedan' | 'SUV' | 'Electric Crossover';
  fuel: FuelType;
  exShowroomPrice: number;
  stock: number;
  imageUrl: string;
  transmission: string;
  mileageOrRange: string;
}

export type LeadSource =
  | 'Walk-in'
  | 'Website'
  | 'Phone'
  | 'Referral'
  | 'Social Media'
  | 'Auto Expo';

export type PurchaseTimeline = 'within 30 days' | '1-3 months' | 'later';

export type LeadStatus =
  | 'New'
  | 'Contacted'
  | 'Test Drive Booked'
  | 'Qualified'
  | 'Lost';

export interface Lead {
  id: string;
  firstName: string;
  lastName: string;
  phone: string;
  email: string;
  source: LeadSource;
  interestedModelId: string;
  budgetRange: string;
  fuelPreference: FuelType;
  purchaseTimeline: PurchaseTimeline;
  exchangeVehicle: boolean;
  financeNeeded: boolean;
  ownerId: string;
  status: LeadStatus;
  lostReason?: string;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface Customer {
  id: string;
  firstName: string;
  lastName: string;
  phone: string;
  email: string;
  city: string;
  segment: 'First-Time Buyer' | 'Family Upgrader' | 'Corporate' | 'EV Enthusiast';
  ownerId: string;
  notes: string;
  createdAt: string;
}

export type TestDriveStatus = 'Scheduled' | 'Completed' | 'No-show' | 'Cancelled';

export type TestDriveSlot =
  | '10:00 AM'
  | '11:30 AM'
  | '02:00 PM'
  | '04:00 PM'
  | '05:30 PM';

export interface TestDrive {
  id: string;
  leadId?: string;
  customerId?: string;
  contactName: string;
  contactPhone: string;
  vehicleId: string;
  executiveId: string;
  date: string; // YYYY-MM-DD
  slot: TestDriveSlot;
  status: TestDriveStatus;
  feedbackRating?: number;
  feedbackNotes?: string;
  createdAt: string;
}

export type DealStage = 'Quotation' | 'Booking' | 'Delivered' | 'Lost';
export type DiscountStatus = 'None' | 'Pending' | 'Approved' | 'Rejected';

export interface Deal {
  id: string;
  title: string;
  leadId?: string;
  customerId: string;
  vehicleId: string;
  ownerId: string;
  stage: DealStage;
  exShowroomPrice: number;
  discountRequested: number;
  discountStatus: DiscountStatus;
  discountReason?: string;
  discountReviewedBy?: string;
  finalValue: number;
  financeOpted: boolean;
  expectedCloseDate: string;
  lostReason?: string;
  createdAt: string;
  updatedAt: string;
}

export type ServiceType =
  | 'Periodic Maintenance'
  | 'Warranty Check'
  | 'Body & Paint'
  | 'EV Battery Health'
  | 'Accessory Fitment';

export interface ServiceVisit {
  id: string;
  customerId: string;
  vehicleId: string;
  registrationNo: string;
  serviceType: ServiceType;
  advisorName: string;
  visitDate: string;
  cost: number;
  status: 'Completed' | 'In Service' | 'Scheduled';
  csatRating: number;
  notes: string;
}

export interface ActivityLog {
  id: string;
  recordType: 'lead' | 'deal' | 'customer' | 'testDrive';
  recordId: string;
  type: 'Call' | 'WhatsApp' | 'Email' | 'Meeting' | 'Note' | 'Status Change' | 'Discount Approval';
  summary: string;
  authorName: string;
  createdAt: string;
}

export interface FeedbackEntry {
  id: string;
  recordType: 'lead' | 'deal' | 'customer' | 'testDrive';
  recordId: string;
  rating: number;
  comment: string;
  submittedBy: string;
  createdAt: string;
}

export interface CrmDataset {
  users: ShowroomUser[];
  vehicles: Vehicle[];
  leads: Lead[];
  customers: Customer[];
  testDrives: TestDrive[];
  deals: Deal[];
  serviceVisits: ServiceVisit[];
  activities: ActivityLog[];
  feedbacks: FeedbackEntry[];
}

export type AppSection =
  | 'home'
  | 'leads'
  | 'testDrives'
  | 'deals'
  | 'customers'
  | 'vehicles'
  | 'reports'
  | 'demoGuide';

export type ReportTab = 'sources' | 'funnel' | 'models' | 'executives' | 'service';
