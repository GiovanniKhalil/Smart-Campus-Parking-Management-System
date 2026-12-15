import {
  AccessDecision,
  AccessDirection,
  AccessLog,
  FacultyMember,
  Gate,
  ParkingAdministrator,
  ParkingPermit,
  ParkingZone,
  PermitRequest,
  PermitRequestStatus,
  PermitStatus,
  PermitType,
  Report,
  Role,
  SecurityOfficer,
  Student,
  SystemAdministrator,
  UniversityManagement,
  UniversityStaff,
  User,
  Vehicle,
  Violation,
  ViolationStatus,
  ViolationType,
  Visitor,
  VisitorPermit,
} from '../models';

export interface UniversityDirectoryEntry {
  universityId: string;
  category: 'Student' | 'FacultyMember' | 'UniversityStaff';
  fullName: string;
  departmentOrUnit: string;
}

export interface NotificationRecord {
  id: string;
  recipientType: 'USER' | 'SECURITY_OFFICER' | 'PARKING_ADMIN';
  recipientId: string;
  message: string;
  createdAt: string;
  read: boolean;
}

export interface OccupancyHistoryEntry {
  id: string;
  zoneId: string;
  spaceId: string;
  isOccupied: boolean;
  availableCount: number;
  timestamp: string;
}

export interface SeedPayload {
  roles: Role[];
  users: User[];
  vehicles: Vehicle[];
  zones: ParkingZone[];
  gates: Gate[];
  permitRequests: PermitRequest[];
  permits: ParkingPermit[];
  visitors: Visitor[];
  violations: Violation[];
  accessLogs: AccessLog[];
  reports: Report[];
  notifications: NotificationRecord[];
  occupancyHistory: OccupancyHistoryEntry[];
  universityDirectory: UniversityDirectoryEntry[];
}

/**
 * Generates realistic Egyptian university seed data for immediate testing of all SCPMS roles & workflows.
 */
export function createInitialSeedData(): SeedPayload {
  const now = new Date();
  const twoHoursAgo = new Date(now.getTime() - 2 * 60 * 60 * 1000);
  const oneDayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);

  // 1. Roles with explicit RBAC permissions (FR15, UC04, UC25)
  const roleStudent = new Role('ROLE_STUDENT', 'Student', [
    'REGISTER_VEHICLE',
    'SUBMIT_PERMIT_REQUEST',
    'VIEW_PERMIT_STATUS',
    'VIEW_AVAILABILITY',
    'PAY_FINE',
  ]);
  const roleFaculty = new Role('ROLE_FACULTY', 'FacultyMember', [
    'REGISTER_VEHICLE',
    'SUBMIT_PERMIT_REQUEST',
    'VIEW_PERMIT_STATUS',
    'VIEW_AVAILABILITY',
    'PAY_FINE',
  ]);
  const roleStaff = new Role('ROLE_STAFF', 'UniversityStaff', [
    'REGISTER_VEHICLE',
    'SUBMIT_PERMIT_REQUEST',
    'VIEW_PERMIT_STATUS',
    'VIEW_AVAILABILITY',
    'PAY_FINE',
    'REGISTER_VISITOR',
  ]);
  const roleParkingAdmin = new Role('ROLE_PARKING_ADMIN', 'ParkingAdministrator', [
    'REVIEW_PERMIT_REQUEST',
    'ISSUE_PERMIT',
    'RENEW_PERMIT',
    'REVOKE_PERMIT',
    'MANAGE_ZONES',
    'MANAGE_VIOLATIONS',
    'SEARCH_VEHICLE',
    'GENERATE_REPORTS',
    'VIEW_AVAILABILITY',
  ]);
  const roleSecurityOfficer = new Role('ROLE_SECURITY_OFFICER', 'SecurityOfficer', [
    'REGISTER_VISITOR',
    'VERIFY_VEHICLE',
    'RECORD_VIOLATION',
    'SEARCH_VEHICLE',
    'VIEW_AVAILABILITY',
    'AUTHORIZE_GATE',
  ]);
  const roleSystemAdmin = new Role('ROLE_SYSTEM_ADMIN', 'SystemAdministrator', [
    'MANAGE_ACCOUNTS',
    'ASSIGN_ROLES',
    'CHECK_PERMISSIONS',
    'CREATE_STAFF_ACCOUNT',
    'DEACTIVATE_ACCOUNT',
  ]);
  const roleManagement = new Role('ROLE_MANAGEMENT', 'UniversityManagement', [
    'GENERATE_REPORTS',
    'VIEW_REPORTS',
    'VIEW_AVAILABILITY',
  ]);

  const roles = [
    roleStudent,
    roleFaculty,
    roleStaff,
    roleParkingAdmin,
    roleSecurityOfficer,
    roleSystemAdmin,
    roleManagement,
  ];

  // 2. Seed Users across all 7 concrete roles (Password = '123')
  const studentZiad = new Student(
    'USR-STU-1',
    '20256004',
    'Ziad Ashraf',
    'ziad.20256004@cu.edu.eg',
    '123',
    true,
    roleStudent,
    '20256004',
    'Computer Science'
  );
  const facultyLamia = new FacultyMember(
    'USR-FAC-1',
    '1001',
    'Dr. Lamia',
    'lamia.1001@cu.edu.eg',
    '123',
    true,
    roleFaculty,
    '1001',
    'Artificial Intelligence'
  );
  const staffAhmed = new UniversityStaff(
    'USR-STF-1',
    '3001',
    'Ahmed Staff',
    'ahmed.3001@cu.edu.eg',
    '123',
    true,
    roleStaff,
    '3001',
    'Campus Facilities & Security Support'
  );
  const parkingAdmin = new ParkingAdministrator(
    'USR-PA-1',
    'admin1',
    'Tarek El-Masry',
    'admin1@cu.edu.eg',
    '123',
    true,
    roleParkingAdmin,
    'EMP-PA-01'
  );
  const securityOfficer = new SecurityOfficer(
    'USR-SEC-1',
    'sec1',
    'Khaled Mansour',
    'sec1@cu.edu.eg',
    '123',
    true,
    roleSecurityOfficer,
    'BADGE-SEC-01'
  );
  const systemAdmin = new SystemAdministrator(
    'USR-SYS-1',
    'sysadmin',
    'Nourhan Adel',
    'sysadmin@cu.edu.eg',
    '123',
    true,
    roleSystemAdmin,
    'SYS-ADMIN-01'
  );
  const managementUser = new UniversityManagement(
    'USR-MGT-1',
    'mgmt1',
    'Prof. Sherif Kamel',
    'mgmt1@cu.edu.eg',
    '123',
    true,
    roleManagement,
    'Vice President for Campus Affairs'
  );

  const users: User[] = [
    studentZiad,
    facultyLamia,
    staffAhmed,
    parkingAdmin,
    securityOfficer,
    systemAdmin,
    managementUser,
  ];

  // 3. Parking Zones + Composed ParkingSpace objects + Aggregated Gates
  const zoneA = new ParkingZone('ZONE-A', 'Zone A (Students)', 50, 'Student');
  for (let i = 1; i <= 50; i++) {
    const pad = String(i).padStart(2, '0');
    zoneA.createSpace(`A-S${pad}`, i, i <= 12);
  }
  const gateA = new Gate('GATE-A', 'Student Gate (El-Nahda)', '192.168.10.11', zoneA, true);
  zoneA.addGate(gateA);

  const zoneB = new ParkingZone('ZONE-B', 'Zone B (Faculty)', 30, 'Faculty,Staff');
  for (let i = 1; i <= 30; i++) {
    const pad = String(i).padStart(2, '0');
    zoneB.createSpace(`B-S${pad}`, i, i <= 8);
  }
  const gateB = new Gate('GATE-B', 'Faculty & Administration Gate', '192.168.10.12', zoneB, true);
  zoneB.addGate(gateB);

  const zoneV = new ParkingZone('ZONE-V', 'Zone V (Visitors)', 20, 'Visitor');
  for (let i = 1; i <= 20; i++) {
    const pad = String(i).padStart(2, '0');
    zoneV.createSpace(`V-S${pad}`, i, i <= 4);
  }
  const gateV = new Gate('GATE-V', 'Main Visitor Gate', '192.168.10.13', zoneV, true);
  zoneV.addGate(gateV);

  const zones = [zoneA, zoneB, zoneV];
  const gates = [gateA, gateB, gateV];

  // 4. Sample Vehicles (Student 20256004 starts with 1 pre-registered vehicle)
  const vehZiad = new Vehicle('VEH-1', 'CAI-4821', 'Hyundai', 'Elantra', 'Silver');
  studentZiad.registerVehicle(vehZiad);

  const vehLamia = new Vehicle('VEH-2', 'CAI-9012', 'Toyota', 'Corolla', 'White');
  facultyLamia.registerVehicle(vehLamia);

  const vehAhmed = new Vehicle('VEH-3', 'GIZ-3310', 'Kia', 'Cerato', 'Black');
  staffAhmed.registerVehicle(vehAhmed);

  const vehicles = [vehZiad, vehLamia, vehAhmed];

  // 5. Permit Requests & Active Permits
  const reqZiad = new PermitRequest(
    'REQ-1001',
    oneDayAgo,
    PermitRequestStatus.APPROVED,
    vehZiad,
    zoneA,
    studentZiad
  );
  reqZiad.setDecisionDate(oneDayAgo);
  vehZiad.addPermitRequest(reqZiad);
  studentZiad.addPermitRequest(reqZiad);

  const permitZiad = new ParkingPermit(
    'PRM-1001',
    PermitType.SEMESTER,
    oneDayAgo,
    undefined,
    PermitStatus.ACTIVE,
    vehZiad,
    zoneA,
    reqZiad
  );
  permitZiad.calculateExpiry(oneDayAgo);
  reqZiad.setIssuedPermit(permitZiad);
  vehZiad.addPermit(permitZiad);

  // Pending request for Dr. Lamia (ready for Admin approval/rejection)
  const reqLamia = new PermitRequest(
    'REQ-1002',
    twoHoursAgo,
    PermitRequestStatus.PENDING,
    vehLamia,
    zoneB,
    facultyLamia
  );
  vehLamia.addPermitRequest(reqLamia);
  facultyLamia.addPermitRequest(reqLamia);

  // Active annual permit for Ahmed Staff
  const reqAhmed = new PermitRequest(
    'REQ-1003',
    oneDayAgo,
    PermitRequestStatus.APPROVED,
    vehAhmed,
    zoneB,
    staffAhmed
  );
  reqAhmed.setDecisionDate(oneDayAgo);
  vehAhmed.addPermitRequest(reqAhmed);
  staffAhmed.addPermitRequest(reqAhmed);

  const permitAhmed = new ParkingPermit(
    'PRM-1002',
    PermitType.ANNUAL,
    oneDayAgo,
    undefined,
    PermitStatus.ACTIVE,
    vehAhmed,
    zoneB,
    reqAhmed
  );
  permitAhmed.calculateExpiry(oneDayAgo);
  reqAhmed.setIssuedPermit(permitAhmed);
  vehAhmed.addPermit(permitAhmed);

  const permitRequests = [reqZiad, reqLamia, reqAhmed];

  // 6. Sample Visitor & 24-hour VisitorPermit
  const visitorKarim = new Visitor('VIS-1', 'Karim Nabil', '01001234567', 'MNU-7744');
  const visitorPermit = new VisitorPermit(
    'VPRM-1001',
    securityOfficer.getBadgeNumber(),
    'MNU-7744',
    twoHoursAgo,
    zoneV,
    visitorKarim
  );
  visitorKarim.addPermit(visitorPermit);

  const visitors = [visitorKarim];
  const permits: ParkingPermit[] = [permitZiad, permitAhmed, visitorPermit];

  // 7. Sample Violations & Fines
  const vio1 = new Violation(
    'VIO-1',
    ViolationType.WRONG_ZONE,
    twoHoursAgo,
    'Zone B - Faculty',
    ViolationStatus.RECORDED,
    'Vehicle entered faculty lot during peak hour without Zone B permit.',
    vehZiad,
    securityOfficer
  );

  const vio2 = new Violation(
    'VIO-2',
    ViolationType.NO_PERMIT,
    oneDayAgo,
    'Zone A - Students',
    ViolationStatus.RECORDED,
    'Parked inside Zone A without valid zone permit display.',
    vehAhmed,
    securityOfficer
  );
  vio2.confirm(); // Creates Fine FINE-VIO-2 = 200 EGP (Unpaid) per BR5

  const violations = [vio1, vio2];

  // 8. Sample Access Logs
  const log1 = new AccessLog(
    'LOG-1',
    'CAI-4821',
    AccessDirection.ENTRY,
    AccessDecision.GRANTED,
    twoHoursAgo,
    gateA,
    vehZiad
  );
  gateA.addAccessLog(log1);

  const log2 = new AccessLog(
    'LOG-2',
    'UNK-999',
    AccessDirection.ENTRY,
    AccessDecision.DENIED,
    twoHoursAgo,
    gateB,
    undefined
  );
  gateB.addAccessLog(log2);

  const accessLogs = [log1, log2];

  // 9. University Directory of Valid IDs (for UC01/AT-01/AT-02 registration checks)
  const universityDirectory: UniversityDirectoryEntry[] = [
    {
      universityId: '20256004',
      category: 'Student',
      fullName: 'Ziad Ashraf',
      departmentOrUnit: 'Computer Science',
    },
    {
      universityId: '20256021',
      category: 'Student',
      fullName: 'Ahmed Mohsen Hanafi',
      departmentOrUnit: 'Information Systems',
    },
    {
      universityId: '20256103',
      category: 'Student',
      fullName: 'Ali Tamer Ali',
      departmentOrUnit: 'Computer Science',
    },
    {
      universityId: '20256059',
      category: 'Student',
      fullName: 'Youssef El Sayed Mohamed',
      departmentOrUnit: 'Artificial Intelligence',
    },
    {
      universityId: '20256028',
      category: 'Student',
      fullName: 'Giovanni Ayman Samir',
      departmentOrUnit: 'Software Engineering',
    },
    {
      universityId: '1001',
      category: 'FacultyMember',
      fullName: 'Dr. Lamia',
      departmentOrUnit: 'Artificial Intelligence',
    },
    {
      universityId: '1002',
      category: 'FacultyMember',
      fullName: 'Dr. Mona Hassan',
      departmentOrUnit: 'Computer Science',
    },
    {
      universityId: '3001',
      category: 'UniversityStaff',
      fullName: 'Ahmed Staff',
      departmentOrUnit: 'Campus Facilities & Security Support',
    },
    {
      universityId: '3002',
      category: 'UniversityStaff',
      fullName: 'Hossam El-Din',
      departmentOrUnit: 'Student Affairs',
    },
  ];

  const notifications: NotificationRecord[] = [
    {
      id: 'NTF-1',
      recipientType: 'PARKING_ADMIN',
      recipientId: 'admin1',
      message: 'New pending permit request REQ-1002 submitted by Dr. Lamia for Zone B.',
      createdAt: twoHoursAgo.toISOString(),
      read: false,
    },
    {
      id: 'NTF-2',
      recipientType: 'USER',
      recipientId: 'USR-STF-1',
      message: 'Fine FINE-VIO-2 issued for 200 EGP (No Permit). Status: Unpaid.',
      createdAt: oneDayAgo.toISOString(),
      read: false,
    },
  ];

  const occupancyHistory: OccupancyHistoryEntry[] = [
    {
      id: 'OCC-1',
      zoneId: 'ZONE-A',
      spaceId: 'A-S12',
      isOccupied: true,
      availableCount: zoneA.getAvailableCount(),
      timestamp: twoHoursAgo.toISOString(),
    },
  ];

  return {
    roles,
    users,
    vehicles,
    zones,
    gates,
    permitRequests,
    permits,
    visitors,
    violations,
    accessLogs,
    reports: [],
    notifications,
    occupancyHistory,
    universityDirectory,
  };
}
