import {
  ActivityLog,
  CrmDataset,
  Customer,
  Deal,
  DealStage,
  FeedbackEntry,
  Lead,
  LeadSource,
  LeadStatus,
  PurchaseTimeline,
  ServiceType,
  ServiceVisit,
  ShowroomUser,
  TestDrive,
  TestDriveSlot,
  TestDriveStatus,
  Vehicle,
} from '../types/crm';

function daysAgoISO(daysAgo: number): string {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  return d.toISOString();
}

function daysOffsetYMD(offsetDays: number): string {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function createSeedData(): CrmDataset {
  const users: ShowroomUser[] = [
    {
      id: 'exec_1',
      name: 'Anil Sharma',
      role: 'Sales Executive',
      email: 'anil.sharma@example.com',
      phone: '9820100101',
      active: true,
      monthlyTarget: 4500000,
    },
    {
      id: 'exec_2',
      name: 'Pooja Mehta',
      role: 'Sales Executive',
      email: 'pooja.mehta@example.com',
      phone: '9820100102',
      active: true,
      monthlyTarget: 4500000,
    },
    {
      id: 'exec_3',
      name: 'Karan Singh',
      role: 'Sales Executive',
      email: 'karan.singh@example.com',
      phone: '9820100103',
      active: true,
      monthlyTarget: 4000000,
    },
    {
      id: 'exec_4',
      name: 'Sneha Iyer',
      role: 'Sales Executive',
      email: 'sneha.iyer@example.com',
      phone: '9820100104',
      active: true,
      monthlyTarget: 4800000,
    },
    {
      id: 'exec_5',
      name: 'Vikram Rao',
      role: 'Sales Executive',
      email: 'vikram.rao@example.com',
      phone: '9820100105',
      active: true,
      monthlyTarget: 4200000,
    },
    {
      id: 'mgr_1',
      name: 'Meera Kapoor',
      role: 'Showroom Manager',
      email: 'meera.kapoor@example.com',
      phone: '9820100201',
      active: true,
      monthlyTarget: 22000000,
    },
    {
      id: 'cr_1',
      name: 'Ritu Nair',
      role: 'Customer Relations',
      email: 'ritu.nair@example.com',
      phone: '9820100301',
      active: true,
      monthlyTarget: 0,
    },
    {
      id: 'adm_1',
      name: 'Sanjay Verma',
      role: 'Admin',
      email: 'sanjay.verma@example.com',
      phone: '9820100401',
      active: true,
      monthlyTarget: 0,
    },
  ];

  const vehicles: Vehicle[] = [
    {
      id: 'veh_1',
      name: 'Nova Spark LXi Petrol',
      bodyType: 'Hatchback',
      fuel: 'Petrol',
      exShowroomPrice: 620000,
      stock: 8,
      imageUrl: '/src/assets/images/nova_spark_petrol_1796558522332.jpg',
      transmission: '5-Speed Manual',
      mileageOrRange: '21.4 km/l',
    },
    {
      id: 'veh_2',
      name: 'Nova Spark ZXi CNG',
      bodyType: 'Hatchback',
      fuel: 'CNG',
      exShowroomPrice: 740000,
      stock: 5,
      imageUrl: '/src/assets/images/nova_spark_cng_1796558522638.jpg',
      transmission: '5-Speed Manual',
      mileageOrRange: '31.2 km/kg',
    },
    {
      id: 'veh_3',
      name: 'Nova Aria VXi Petrol',
      bodyType: 'Sedan',
      fuel: 'Petrol',
      exShowroomPrice: 1090000,
      stock: 4,
      imageUrl: '/src/assets/images/nova_aria_sedan_1796558522587.jpg',
      transmission: '6-Speed Automatic',
      mileageOrRange: '18.6 km/l',
    },
    {
      id: 'veh_4',
      name: 'Nova Terra ZX Petrol',
      bodyType: 'SUV',
      fuel: 'Petrol',
      exShowroomPrice: 1380000,
      stock: 6,
      imageUrl: '/src/assets/images/nova_terra_petrol_1796558522689.jpg',
      transmission: '6-Speed Torque Converter',
      mileageOrRange: '16.2 km/l',
    },
    {
      id: 'veh_5',
      name: 'Nova Terra ZX Diesel',
      bodyType: 'SUV',
      fuel: 'Diesel',
      exShowroomPrice: 1520000,
      stock: 3,
      imageUrl: '/src/assets/images/nova_terra_diesel_1796558523082.jpg',
      transmission: '6-Speed Automatic AWD',
      mileageOrRange: '19.1 km/l',
    },
    {
      id: 'veh_6',
      name: 'Nova Volt Premium EV',
      bodyType: 'Electric Crossover',
      fuel: 'Electric',
      exShowroomPrice: 1750000,
      stock: 2,
      imageUrl: '/src/assets/images/nova_volt_ev_1796558524088.jpg',
      transmission: 'Single-Speed Direct Drive',
      mileageOrRange: '485 km range',
    },
  ];

  const leadNames: Array<[string, string]> = [
    ['Aarav', 'Desai'],
    ['Neha', 'Kulkarni'],
    ['Rohan', 'Malhotra'],
    ['Divya', 'Menon'],
    ['Siddharth', 'Joshi'],
    ['Priya', 'Chatterjee'],
    ['Arjun', 'Reddy'],
    ['Kavita', 'Bhatia'],
    ['Manish', 'Agarwal'],
    ['Ananya', 'Sen'],
    ['Rahul', 'Patel'],
    ['Swati', 'Gokhale'],
    ['Nikhil', 'Bansal'],
    ['Shruti', 'Ranganathan'],
    ['Gaurav', 'Khanna'],
    ['Meenakshi', 'Pillai'],
    ['Varun', 'Chopra'],
    ['Ishita', 'Saxena'],
    ['Deepak', 'Tiwari'],
    ['Nandini', 'Hegde'],
    ['Pranav', 'Jain'],
    ['Tanvi', 'Deshmukh'],
    ['Suresh', 'Naidu'],
    ['Aditi', 'Nambiar'],
    ['Kunal', 'Chawla'],
    ['Pallavi', 'Mishra'],
    ['Harsh', 'Vardhan'],
    ['Roshni', 'Parekh'],
    ['Tarun', 'Bhatt'],
    ['Simran', 'Gill'],
  ];

  const sources: LeadSource[] = [
    'Walk-in',
    'Website',
    'Phone',
    'Referral',
    'Social Media',
    'Auto Expo',
  ];
  const statuses: LeadStatus[] = [
    'New',
    'Contacted',
    'Test Drive Booked',
    'Qualified',
    'New',
    'Contacted',
    'Qualified',
    'Test Drive Booked',
    'Lost',
    'Qualified',
  ];
  const timelines: PurchaseTimeline[] = ['within 30 days', '1-3 months', 'later'];
  const lostReasons = [
    'Chose competitor compact SUV on price',
    'Purchase deferred by 6 months',
    'Financing eligibility shortfall',
    'Required 7-seater configuration',
  ];
  const execIds = ['exec_1', 'exec_2', 'exec_3', 'exec_4', 'exec_5'];

  const leads: Lead[] = leadNames.map(([firstName, lastName], idx) => {
    const vehicle = vehicles[idx % vehicles.length];
    const status = statuses[idx % statuses.length];
    const daysAgo = idx < 10 ? idx * 2 + 1 : idx * 5 + 12; // 10 leads in last ~20 days (this month)
    const budgetRange =
      vehicle.exShowroomPrice < 800000
        ? 'Under Rs. 8L'
        : vehicle.exShowroomPrice <= 1200000
          ? 'Rs. 8L - 12L'
          : vehicle.exShowroomPrice <= 1600000
            ? 'Rs. 12L - 16L'
            : 'Above Rs. 16L';

    return {
      id: `lead_${idx + 1}`,
      firstName,
      lastName,
      phone: `98110${String(10001 + idx).slice(0, 5)}`,
      email: `${firstName.toLowerCase()}.${lastName.toLowerCase()}@example.com`,
      source: sources[idx % sources.length],
      interestedModelId: vehicle.id,
      budgetRange,
      fuelPreference: vehicle.fuel,
      purchaseTimeline: timelines[idx % timelines.length],
      exchangeVehicle: idx % 3 === 0,
      financeNeeded: idx % 2 === 0,
      ownerId: execIds[idx % execIds.length],
      status,
      lostReason: status === 'Lost' ? lostReasons[idx % lostReasons.length] : undefined,
      notes:
        idx % 2 === 0
          ? `Interested in ${vehicle.name} ${vehicle.fuel} variant. Asked about on-road pricing and exchange bonus.`
          : `Requested weekend family evaluation for ${vehicle.name} and EMI breakdown.`,
      createdAt: daysAgoISO(daysAgo),
      updatedAt: daysAgoISO(Math.max(0, daysAgo - 2)),
    };
  });

  const customerNames: Array<[string, string, string]> = [
    ['Rajesh', 'Krishnamurthy', 'Bengaluru'],
    ['Sunita', 'Bhandari', 'Pune'],
    ['Vikrant', 'Bose', 'Kolkata'],
    ['Aparna', 'Subramanian', 'Chennai'],
    ['Mohit', 'Ahuja', 'Gurugram'],
    ['Ritu', 'Sabharwal', 'New Delhi'],
    ['Vivek', 'Kamat', 'Mumbai'],
    ['Shalini', 'Rastogi', 'Noida'],
    ['Prashant', 'Garg', 'Jaipur'],
    ['Lakshmi', 'Narayanan', 'Hyderabad'],
    ['Abhishek', 'Tandon', 'Chandigarh'],
    ['Smita', 'Chaudhary', 'Ahmedabad'],
    ['Kishore', 'Ramachandran', 'Kochi'],
    ['Bhavna', 'Merchant', 'Surat'],
    ['Anirudh', 'Sengupta', 'Mumbai'],
    ['Nirmala', 'Venkatesh', 'Bengaluru'],
    ['Devendra', 'Pawar', 'Pune'],
    ['Rekha', 'Srinivasan', 'Chennai'],
    ['Hemant', 'Khandelwal', 'Indore'],
    ['Geeta', 'Mahajan', 'New Delhi'],
    ['Sandeep', 'Kaur', 'Chandigarh'],
    ['Uday', 'Shetty', 'Mangaluru'],
  ];

  const segments: Customer['segment'][] = [
    'First-Time Buyer',
    'Family Upgrader',
    'Corporate',
    'EV Enthusiast',
  ];

  const customers: Customer[] = customerNames.map(([firstName, lastName, city], idx) => ({
    id: `cust_${idx + 1}`,
    firstName,
    lastName,
    phone: `98450${String(20001 + idx).slice(0, 5)}`,
    email: `${firstName.toLowerCase()}.${lastName.toLowerCase()}@example.com`,
    city,
    segment: segments[idx % segments.length],
    ownerId: execIds[idx % execIds.length],
    notes:
      idx % 2 === 0
        ? 'Prefers WhatsApp updates for insurance & delivery milestones.'
        : 'Long-term household buyer; values transparent accessory pricing.',
    createdAt: daysAgoISO(25 + idx * 7),
  }));

  const slots: TestDriveSlot[] = [
    '10:00 AM',
    '11:30 AM',
    '02:00 PM',
    '04:00 PM',
    '05:30 PM',
  ];
  const tdStatuses: TestDriveStatus[] = [
    'Scheduled',
    'Scheduled',
    'Completed',
    'Completed',
    'Completed',
    'No-show',
    'Cancelled',
  ];

  const testDrives: TestDrive[] = Array.from({ length: 22 }, (_, idx) => {
    const lead = leads[idx];
    const vehicle = vehicles.find((v) => v.id === lead.interestedModelId) ?? vehicles[idx % vehicles.length];
    const isToday = idx < 4;
    const isUpcoming = idx >= 4 && idx < 8;
    const date = isToday
      ? daysOffsetYMD(0)
      : isUpcoming
        ? daysOffsetYMD(idx - 3)
        : daysOffsetYMD(-(idx * 4 + 2));
    const status: TestDriveStatus = isToday
      ? idx === 0
        ? 'Completed'
        : 'Scheduled'
      : isUpcoming
        ? 'Scheduled'
        : tdStatuses[idx % tdStatuses.length];

    return {
      id: `td_${idx + 1}`,
      leadId: lead.id,
      contactName: `${lead.firstName} ${lead.lastName}`,
      contactPhone: lead.phone,
      vehicleId: vehicle.id,
      executiveId: lead.ownerId,
      date,
      slot: slots[idx % slots.length],
      status,
      feedbackRating: status === 'Completed' ? ((idx % 2) + 4) : undefined,
      feedbackNotes:
        status === 'Completed'
          ? 'Smooth cabin refinement and suspension comfort over speed breakers. Customer liked rear legroom.'
          : undefined,
      createdAt: daysAgoISO(isToday ? 2 : idx * 3 + 4),
    };
  });

  const dealStages: DealStage[] = [
    'Quotation',
    'Booking',
    'Delivered',
    'Quotation',
    'Booking',
    'Delivered',
    'Quotation',
    'Booking',
    'Delivered',
    'Lost',
  ];

  const deals: Deal[] = Array.from({ length: 20 }, (_, idx) => {
    const customer = customers[idx];
    const lead = leads[idx];
    const vehicle = vehicles[idx % vehicles.length];
    const stage = dealStages[idx % dealStages.length];
    const hasDiscount = idx % 3 === 0 || idx === 1 || idx === 4;
    const discountRequested = hasDiscount ? (idx % 2 === 0 ? 35000 : 50000) : 0;
    const discountStatus = !hasDiscount
      ? 'None'
      : stage === 'Delivered'
        ? 'Approved'
        : idx % 4 === 0
          ? 'Pending'
          : idx % 5 === 0
            ? 'Rejected'
            : 'Approved';
    const appliedDiscount = discountStatus === 'Approved' ? discountRequested : 0;
    const daysAgo = idx * 8 + 3;

    return {
      id: `deal_${idx + 1}`,
      title: `${customer.firstName} ${customer.lastName} — ${vehicle.name}`,
      leadId: lead.id,
      customerId: customer.id,
      vehicleId: vehicle.id,
      ownerId: execIds[idx % execIds.length],
      stage,
      exShowroomPrice: vehicle.exShowroomPrice,
      discountRequested,
      discountStatus,
      discountReason: hasDiscount
        ? 'Corporate loyalty & competing showroom quote match'
        : undefined,
      discountReviewedBy:
        discountStatus === 'Approved' || discountStatus === 'Rejected'
          ? 'Meera Kapoor'
          : undefined,
      finalValue: vehicle.exShowroomPrice - appliedDiscount,
      financeOpted: idx % 2 === 0,
      expectedCloseDate: daysOffsetYMD(stage === 'Delivered' ? -daysAgo : 10 + idx),
      lostReason:
        stage === 'Lost' ? 'Selected pre-owned luxury alternative' : undefined,
      createdAt: daysAgoISO(daysAgo + 12),
      updatedAt: daysAgoISO(daysAgo),
    };
  });

  const serviceTypes: ServiceType[] = [
    'Periodic Maintenance',
    'Warranty Check',
    'Body & Paint',
    'EV Battery Health',
    'Accessory Fitment',
  ];
  const advisors = ['Rakesh Nair', 'Deepa Menon', 'Farhan Ali', 'Sonal Kulkarni'];

  const serviceVisits: ServiceVisit[] = Array.from({ length: 25 }, (_, idx) => {
    const customer = customers[idx % customers.length];
    const vehicle = vehicles[idx % vehicles.length];
    const status: ServiceVisit['status'] =
      idx < 3 ? 'Scheduled' : idx < 6 ? 'In Service' : 'Completed';
    const cost =
      serviceTypes[idx % serviceTypes.length] === 'Body & Paint'
        ? 18500
        : serviceTypes[idx % serviceTypes.length] === 'Accessory Fitment'
          ? 12400
          : 5800 + (idx % 4) * 1200;
    return {
      id: `srv_${idx + 1}`,
      customerId: customer.id,
      vehicleId: vehicle.id,
      registrationNo: `MH 02 DQ ${4100 + idx}`,
      serviceType:
        vehicle.fuel === 'Electric'
          ? 'EV Battery Health'
          : serviceTypes[idx % serviceTypes.length],
      advisorName: advisors[idx % advisors.length],
      visitDate: idx < 3 ? daysOffsetYMD(idx + 1) : daysOffsetYMD(-(idx * 6 + 3)),
      cost,
      status,
      csatRating: status === 'Completed' ? (idx % 3 === 0 ? 4 : 5) : 5,
      notes:
        status === 'Completed'
          ? 'Multi-point inspection completed and vehicle washed prior to handover.'
          : 'Customer requested synthetic oil & cabin filter check.',
    };
  });

  const activities: ActivityLog[] = [
    ...leads.slice(0, 12).map((l, idx) => ({
      id: `act_l_${idx + 1}`,
      recordType: 'lead' as const,
      recordId: l.id,
      type: (idx % 2 === 0 ? 'Call' : 'WhatsApp') as ActivityLog['type'],
      summary: `Shared on-road quote brochure and scheduled follow-up for ${
        vehicles.find((v) => v.id === l.interestedModelId)?.name ?? 'vehicle'
      }.`,
      authorName: users.find((u) => u.id === l.ownerId)?.name ?? 'Anil Sharma',
      createdAt: daysAgoISO(idx + 1),
    })),
    ...deals.slice(0, 10).map((d, idx) => ({
      id: `act_d_${idx + 1}`,
      recordType: 'deal' as const,
      recordId: d.id,
      type: (d.discountStatus === 'Approved' ? 'Discount Approval' : 'Meeting') as ActivityLog['type'],
      summary:
        d.discountStatus === 'Approved'
          ? `Manager approved Rs. ${d.discountRequested.toLocaleString('en-IN')} corporate discount.`
          : `Reviewed finance & insurance options with ${d.title.split(' — ')[0]}.`,
      authorName: users.find((u) => u.id === d.ownerId)?.name ?? 'Meera Kapoor',
      createdAt: daysAgoISO(idx + 2),
    })),
  ];

  const feedbacks: FeedbackEntry[] = [
    {
      id: 'fb_1',
      recordType: 'lead',
      recordId: 'lead_1',
      rating: 5,
      comment: 'Quick callback within 15 minutes of website enquiry.',
      submittedBy: 'Anil Sharma',
      createdAt: daysAgoISO(2),
    },
    {
      id: 'fb_2',
      recordType: 'deal',
      recordId: 'deal_1',
      rating: 5,
      comment: 'Transparent ex-showroom & accessory breakup helped speed up booking.',
      submittedBy: 'Meera Kapoor',
      createdAt: daysAgoISO(4),
    },
    {
      id: 'fb_3',
      recordType: 'customer',
      recordId: 'cust_1',
      rating: 5,
      comment: 'Very satisfied with first free inspection and punctual delivery.',
      submittedBy: 'Ritu Nair',
      createdAt: daysAgoISO(8),
    },
  ];

  return {
    users,
    vehicles,
    leads,
    customers,
    testDrives,
    deals,
    serviceVisits,
    activities,
    feedbacks,
  };
}
