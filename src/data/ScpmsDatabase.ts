import {
  AccessLog,
  FacultyMember,
  Fine,
  Gate,
  ParkingAdministrator,
  ParkingPermit,
  ParkingZone,
  PermitRequest,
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
  Visitor,
  VisitorPermit,
} from '../models';
import {
  createInitialSeedData,
  type NotificationRecord,
  type OccupancyHistoryEntry,
  type UniversityDirectoryEntry,
} from './seedData';

const STORAGE_KEY = 'scpms_database_v1';

interface SerializedRole {
  roleId: string;
  roleName: string;
  permissions: string[];
}

interface SerializedUser {
  kind:
    | 'Student'
    | 'FacultyMember'
    | 'UniversityStaff'
    | 'ParkingAdministrator'
    | 'SecurityOfficer'
    | 'SystemAdministrator'
    | 'UniversityManagement';
  userId: string;
  universityId: string;
  fullName: string;
  email: string;
  passwordHash: string;
  isActive: boolean;
  roleId: string;
  extra: Record<string, string>;
}

interface SerializedVehicle {
  vehicleId: string;
  plateNumber: string;
  make: string;
  model: string;
  color: string;
  ownerId?: string;
}

interface SerializedSpace {
  spaceId: string;
  spaceNumber: number;
  isOccupied: boolean;
}

interface SerializedZone {
  zoneId: string;
  zoneName: string;
  capacity: number;
  allowedCategory: string;
  occupiedCount: number;
  spaces: SerializedSpace[];
  gateIds: string[];
}

interface SerializedGate {
  gateId: string;
  location: string;
  controllerAddress: string;
  zoneId?: string;
  isOnline: boolean;
}

interface SerializedPermitRequest {
  requestId: string;
  submittedAt: string;
  status: string;
  rejectionReason: string;
  decisionDate: string | null;
  vehicleId?: string;
  zoneId?: string;
  requesterId?: string;
  issuedPermitId?: string;
}

interface SerializedPermit {
  kind: 'ParkingPermit' | 'VisitorPermit';
  permitId: string;
  permitType: string;
  issueDate: string;
  expiryDate: string;
  status: string;
  revocationReason?: string;
  vehicleId?: string;
  zoneId?: string;
  requestId?: string;
  validityHours?: number;
  issuedBy?: string;
  plateNumber?: string;
  visitorId?: string;
}

interface SerializedVisitor {
  visitorId: string;
  fullName: string;
  phone: string;
  plateNumber: string;
  permitIds: string[];
}

interface SerializedFine {
  fineId: string;
  violationId: string;
  amount: number;
  issuedDate: string;
  status: string;
  paymentMethod?: string;
}

interface SerializedViolation {
  violationId: string;
  violationType: string;
  recordedAt: string;
  location: string;
  status: string;
  notes: string;
  cancellationReason: string;
  vehicleId?: string;
  recordedById?: string;
  fine?: SerializedFine | null;
}

interface SerializedAccessLog {
  logId: string;
  timestamp: string;
  plateNumber: string;
  direction: string;
  decision: string;
  gateId?: string;
  vehicleId?: string;
}

interface SerializedReport {
  reportId: string;
  reportType: string;
  generatedAt: string;
  content: string;
}

export interface SerializedDatabaseSnapshot {
  version: number;
  savedAt: string;
  roles: SerializedRole[];
  users: SerializedUser[];
  vehicles: SerializedVehicle[];
  zones: SerializedZone[];
  gates: SerializedGate[];
  permitRequests: SerializedPermitRequest[];
  permits: SerializedPermit[];
  visitors: SerializedVisitor[];
  violations: SerializedViolation[];
  accessLogs: SerializedAccessLog[];
  reports: SerializedReport[];
  notifications: NotificationRecord[];
  occupancyHistory: OccupancyHistoryEntry[];
  universityDirectory: UniversityDirectoryEntry[];
}

/**
 * ScpmsDatabase
 *
 * Persistent JSON-based object store synced with `localStorage` (with safe in-memory fallback
 * when running outside a browser environment). Handles lossless serialization/hydration of all
 * 22 OOP model classes, plus `.json` database export/import and seed reset.
 */
export class ScpmsDatabase {
  public roles: Role[] = [];
  public users: User[] = [];
  public vehicles: Vehicle[] = [];
  public zones: ParkingZone[] = [];
  public gates: Gate[] = [];
  public permitRequests: PermitRequest[] = [];
  public permits: ParkingPermit[] = [];
  public visitors: Visitor[] = [];
  public violations: Violation[] = [];
  public accessLogs: AccessLog[] = [];
  public reports: Report[] = [];
  public notifications: NotificationRecord[] = [];
  public occupancyHistory: OccupancyHistoryEntry[] = [];
  public universityDirectory: UniversityDirectoryEntry[] = [];

  private memoryStorageFallback: string | null = null;
  private readonly storageKey: string;

  constructor(storageKey: string = STORAGE_KEY, autoLoad: boolean = true) {
    this.storageKey = storageKey;
    if (autoLoad) {
      this.load();
    }
  }

  private getStorage(): Storage | null {
    try {
      if (typeof globalThis !== 'undefined' && 'localStorage' in globalThis && globalThis.localStorage) {
        return globalThis.localStorage;
      }
    } catch {
      return null;
    }
    return null;
  }

  public load(): void {
    const storage = this.getStorage();
    const raw = storage ? storage.getItem(this.storageKey) : this.memoryStorageFallback;
    if (raw) {
      try {
        this.importDatabaseJson(raw);
        return;
      } catch {
        // Corrupted JSON falls back cleanly to seed data
      }
    }
    this.resetToSeedData();
  }

  public persist(): void {
    const json = this.exportDatabaseJson();
    const storage = this.getStorage();
    if (storage) {
      storage.setItem(this.storageKey, json);
    } else {
      this.memoryStorageFallback = json;
    }
  }

  public resetToSeedData(): void {
    const seed = createInitialSeedData();
    this.roles = seed.roles;
    this.users = seed.users;
    this.vehicles = seed.vehicles;
    this.zones = seed.zones;
    this.gates = seed.gates;
    this.permitRequests = seed.permitRequests;
    this.permits = seed.permits;
    this.visitors = seed.visitors;
    this.violations = seed.violations;
    this.accessLogs = seed.accessLogs;
    this.reports = seed.reports;
    this.notifications = seed.notifications;
    this.occupancyHistory = seed.occupancyHistory;
    this.universityDirectory = seed.universityDirectory;
    this.persist();
  }

  public exportDatabaseJson(): string {
    const snapshot: SerializedDatabaseSnapshot = {
      version: 1,
      savedAt: new Date().toISOString(),
      roles: this.roles.map((r) => ({
        roleId: r.getRoleId(),
        roleName: r.getRoleName(),
        permissions: r.getPermissions(),
      })),
      users: this.users.map((u): SerializedUser => {
        const base = {
          userId: u.getUserId(),
          universityId: u.getUniversityId(),
          fullName: u.getFullName(),
          email: u.getEmail(),
          passwordHash: u.getPasswordHash(),
          isActive: u.getIsActive(),
          roleId: u.getRole().getRoleId(),
        };
        if (u instanceof Student) {
          return {
            ...base,
            kind: 'Student',
            extra: { studentId: u.getStudentId(), department: u.getDepartment() },
          };
        }
        if (u instanceof FacultyMember) {
          return {
            ...base,
            kind: 'FacultyMember',
            extra: { facultyId: u.getFacultyId(), department: u.getDepartment() },
          };
        }
        if (u instanceof UniversityStaff) {
          return {
            ...base,
            kind: 'UniversityStaff',
            extra: { staffId: u.getStaffId(), unit: u.getUnit() },
          };
        }
        if (u instanceof ParkingAdministrator) {
          return {
            ...base,
            kind: 'ParkingAdministrator',
            extra: { employeeId: u.getEmployeeId() },
          };
        }
        if (u instanceof SecurityOfficer) {
          return {
            ...base,
            kind: 'SecurityOfficer',
            extra: { badgeNumber: u.getBadgeNumber() },
          };
        }
        if (u instanceof SystemAdministrator) {
          return {
            ...base,
            kind: 'SystemAdministrator',
            extra: { adminCode: u.getAdminCode() },
          };
        }
        if (u instanceof UniversityManagement) {
          return {
            ...base,
            kind: 'UniversityManagement',
            extra: { position: u.getPosition() },
          };
        }
        throw new Error(`Unsupported User subclass: ${u.getUserCategory()}`);
      }),
      vehicles: this.vehicles.map((v) => ({
        vehicleId: v.getVehicleId(),
        plateNumber: v.getPlateNumber(),
        make: v.getMake(),
        model: v.getModel(),
        color: v.getColor(),
        ownerId: v.getOwner()?.getUserId(),
      })),
      zones: this.zones.map((z) => ({
        zoneId: z.getZoneId(),
        zoneName: z.getZoneName(),
        capacity: z.getCapacity(),
        allowedCategory: z.getAllowedCategory(),
        occupiedCount: z.getOccupiedCount(),
        spaces: z.getSpaces().map((s) => ({
          spaceId: s.getSpaceId(),
          spaceNumber: s.getSpaceNumber(),
          isOccupied: s.getIsOccupied(),
        })),
        gateIds: z.getGates().map((g) => g.getGateId()),
      })),
      gates: this.gates.map((g) => ({
        gateId: g.getGateId(),
        location: g.getLocation(),
        controllerAddress: g.getControllerAddress(),
        zoneId: g.getZone()?.getZoneId(),
        isOnline: g.getIsOnline(),
      })),
      permitRequests: this.permitRequests.map((req) => ({
        requestId: req.getRequestId(),
        submittedAt: req.getSubmittedAt().toISOString(),
        status: req.getStatus(),
        rejectionReason: req.getRejectionReason(),
        decisionDate: req.getDecisionDate()?.toISOString() ?? null,
        vehicleId: req.getVehicle()?.getVehicleId(),
        zoneId: req.getZone()?.getZoneId(),
        requesterId: req.getRequester()?.getUserId(),
        issuedPermitId: req.getIssuedPermit()?.getPermitId(),
      })),
      permits: this.permits.map((p): SerializedPermit => {
        const common = {
          permitId: p.getPermitId(),
          permitType: p.getPermitType(),
          issueDate: p.getIssueDate().toISOString(),
          expiryDate: p.getExpiryDate().toISOString(),
          status: p.getStatus(),
          revocationReason: p.getRevocationReason(),
          vehicleId: p.getVehicle()?.getVehicleId(),
          zoneId: p.getZone()?.getZoneId(),
          requestId: p.getRequest()?.getRequestId(),
        };
        if (p instanceof VisitorPermit) {
          return {
            ...common,
            kind: 'VisitorPermit',
            validityHours: p.getValidityHours(),
            issuedBy: p.getIssuedBy(),
            plateNumber: p.getPlateNumber(),
            visitorId: p.getVisitor()?.getVisitorId(),
          };
        }
        return {
          ...common,
          kind: 'ParkingPermit',
        };
      }),
      visitors: this.visitors.map((vis) => ({
        visitorId: vis.getVisitorId(),
        fullName: vis.getFullName(),
        phone: vis.getPhone(),
        plateNumber: vis.getPlateNumber(),
        permitIds: vis.getPermits().map((p) => p.getPermitId()),
      })),
      violations: this.violations.map((vio) => {
        const fine = vio.getFine();
        return {
          violationId: vio.getViolationId(),
          violationType: vio.getViolationType(),
          recordedAt: vio.getRecordedAt().toISOString(),
          location: vio.getLocation(),
          status: vio.getStatus(),
          notes: vio.getNotes(),
          cancellationReason: vio.getCancellationReason(),
          vehicleId: vio.getVehicle()?.getVehicleId(),
          recordedById: vio.getRecordedBy()?.getUserId(),
          fine: fine
            ? {
                fineId: fine.getFineId(),
                violationId: vio.getViolationId(),
                amount: fine.getAmount(),
                issuedDate: fine.getIssuedDate().toISOString(),
                status: fine.getStatus(),
                paymentMethod: fine.getPaymentMethod(),
              }
            : null,
        };
      }),
      accessLogs: this.accessLogs.map((log) => ({
        logId: log.getLogId(),
        timestamp: log.getTimestamp().toISOString(),
        plateNumber: log.getPlateNumber(),
        direction: log.getDirection(),
        decision: log.getDecision(),
        gateId: log.getGate()?.getGateId(),
        vehicleId: log.getVehicle()?.getVehicleId(),
      })),
      reports: this.reports.map((rpt) => ({
        reportId: rpt.getReportId(),
        reportType: rpt.getReportType(),
        generatedAt: rpt.getGeneratedAt().toISOString(),
        content: rpt.getContent(),
      })),
      notifications: [...this.notifications],
      occupancyHistory: [...this.occupancyHistory],
      universityDirectory: [...this.universityDirectory],
    };

    return JSON.stringify(snapshot, null, 2);
  }

  public exportDatabaseFile(fileName: string = 'scpms-database.json'): File {
    const json = this.exportDatabaseJson();
    return new File([json], fileName, { type: 'application/json' });
  }

  public importDatabaseJson(json: string): void {
    const parsed = JSON.parse(json) as SerializedDatabaseSnapshot;
    if (!parsed || !Array.isArray(parsed.roles) || !Array.isArray(parsed.users)) {
      throw new Error('Invalid SCPMS database JSON payload.');
    }

    // 1. Rehydrate Roles
    const roleMap = new Map<string, Role>();
    this.roles = parsed.roles.map((r) => {
      const role = new Role(r.roleId, r.roleName, r.permissions);
      roleMap.set(r.roleId, role);
      return role;
    });

    // 2. Rehydrate Users
    const userMap = new Map<string, User>();
    this.users = parsed.users.map((u) => {
      const role = roleMap.get(u.roleId) ?? this.roles[0];
      let user: User;
      switch (u.kind) {
        case 'Student':
          user = new Student(
            u.userId,
            u.universityId,
            u.fullName,
            u.email,
            u.passwordHash,
            u.isActive,
            role,
            u.extra.studentId ?? u.universityId,
            u.extra.department ?? 'General'
          );
          break;
        case 'FacultyMember':
          user = new FacultyMember(
            u.userId,
            u.universityId,
            u.fullName,
            u.email,
            u.passwordHash,
            u.isActive,
            role,
            u.extra.facultyId ?? u.universityId,
            u.extra.department ?? 'General'
          );
          break;
        case 'UniversityStaff':
          user = new UniversityStaff(
            u.userId,
            u.universityId,
            u.fullName,
            u.email,
            u.passwordHash,
            u.isActive,
            role,
            u.extra.staffId ?? u.universityId,
            u.extra.unit ?? 'Administration'
          );
          break;
        case 'ParkingAdministrator':
          user = new ParkingAdministrator(
            u.userId,
            u.universityId,
            u.fullName,
            u.email,
            u.passwordHash,
            u.isActive,
            role,
            u.extra.employeeId ?? u.universityId
          );
          break;
        case 'SecurityOfficer':
          user = new SecurityOfficer(
            u.userId,
            u.universityId,
            u.fullName,
            u.email,
            u.passwordHash,
            u.isActive,
            role,
            u.extra.badgeNumber ?? u.universityId
          );
          break;
        case 'SystemAdministrator':
          user = new SystemAdministrator(
            u.userId,
            u.universityId,
            u.fullName,
            u.email,
            u.passwordHash,
            u.isActive,
            role,
            u.extra.adminCode ?? u.universityId
          );
          break;
        case 'UniversityManagement':
          user = new UniversityManagement(
            u.userId,
            u.universityId,
            u.fullName,
            u.email,
            u.passwordHash,
            u.isActive,
            role,
            u.extra.position ?? 'Management'
          );
          break;
      }
      userMap.set(u.userId, user);
      return user;
    });

    // 3. Rehydrate Zones & Spaces
    const zoneMap = new Map<string, ParkingZone>();
    this.zones = (parsed.zones ?? []).map((z) => {
      const zone = new ParkingZone(
        z.zoneId,
        z.zoneName,
        z.capacity,
        z.allowedCategory,
        z.occupiedCount
      );
      for (const s of z.spaces ?? []) {
        zone.createSpace(s.spaceId, s.spaceNumber, s.isOccupied);
      }
      if ((z.spaces ?? []).length === 0) {
        zone.setOccupiedCount(z.occupiedCount ?? 0);
      }
      zoneMap.set(z.zoneId, zone);
      return zone;
    });

    // 4. Rehydrate Gates and link to Zones
    const gateMap = new Map<string, Gate>();
    this.gates = (parsed.gates ?? []).map((g) => {
      const zone = g.zoneId ? zoneMap.get(g.zoneId) : undefined;
      const gate = new Gate(
        g.gateId,
        g.location,
        g.controllerAddress,
        zone,
        g.isOnline
      );
      if (zone) {
        zone.addGate(gate);
      }
      gateMap.set(g.gateId, gate);
      return gate;
    });

    // 5. Rehydrate Vehicles and link to CampusMember owners
    const vehicleMap = new Map<string, Vehicle>();
    this.vehicles = (parsed.vehicles ?? []).map((v) => {
      const vehicle = new Vehicle(v.vehicleId, v.plateNumber, v.make, v.model, v.color);
      const owner = v.ownerId ? userMap.get(v.ownerId) : undefined;
      if (owner && 'registerVehicle' in owner && typeof (owner as Student).registerVehicle === 'function') {
        (owner as Student).registerVehicle(vehicle);
      }
      vehicleMap.set(v.vehicleId, vehicle);
      return vehicle;
    });

    // 6. Rehydrate Visitors
    const visitorMap = new Map<string, Visitor>();
    this.visitors = (parsed.visitors ?? []).map((vis) => {
      const visitor = new Visitor(
        vis.visitorId,
        vis.fullName,
        vis.phone,
        vis.plateNumber
      );
      visitorMap.set(vis.visitorId, visitor);
      return visitor;
    });

    // 7. Rehydrate PermitRequests
    const requestMap = new Map<string, PermitRequest>();
    this.permitRequests = (parsed.permitRequests ?? []).map((r) => {
      const vehicle = r.vehicleId ? vehicleMap.get(r.vehicleId) : undefined;
      const zone = r.zoneId ? zoneMap.get(r.zoneId) : undefined;
      const requester = r.requesterId ? userMap.get(r.requesterId) : undefined;
      const req = new PermitRequest(
        r.requestId,
        new Date(r.submittedAt),
        r.status,
        vehicle,
        zone,
        requester as Student | undefined
      );
      req.setRejectionReason(r.rejectionReason ?? '');
      req.setDecisionDate(r.decisionDate ? new Date(r.decisionDate) : null);
      vehicle?.addPermitRequest(req);
      if (requester && 'addPermitRequest' in requester) {
        (requester as Student).addPermitRequest(req);
      }
      requestMap.set(r.requestId, req);
      return req;
    });

    // 8. Rehydrate Permits (ParkingPermit & VisitorPermit)
    const permitMap = new Map<string, ParkingPermit>();
    this.permits = (parsed.permits ?? []).map((p) => {
      const zone = p.zoneId ? zoneMap.get(p.zoneId) : undefined;
      if (p.kind === 'VisitorPermit') {
        const visitor = p.visitorId ? visitorMap.get(p.visitorId) : undefined;
        const vPermit = new VisitorPermit(
          p.permitId,
          p.issuedBy ?? 'sec1',
          p.plateNumber ?? '',
          new Date(p.issueDate),
          zone,
          visitor,
          p.validityHours ?? 24
        );
        vPermit.setExpiryDate(new Date(p.expiryDate));
        vPermit.setStatus(p.status);
        vPermit.setRevocationReason(p.revocationReason);
        visitor?.addPermit(vPermit);
        permitMap.set(p.permitId, vPermit);
        return vPermit;
      }

      const vehicle = p.vehicleId ? vehicleMap.get(p.vehicleId) : undefined;
      const request = p.requestId ? requestMap.get(p.requestId) : undefined;
      const permit = new ParkingPermit(
        p.permitId,
        p.permitType,
        new Date(p.issueDate),
        new Date(p.expiryDate),
        p.status,
        vehicle,
        zone,
        request
      );
      permit.setRevocationReason(p.revocationReason);
      vehicle?.addPermit(permit);
      request?.setIssuedPermit(permit);
      permitMap.set(p.permitId, permit);
      return permit;
    });

    // 9. Rehydrate Violations & Composed Fines
    this.violations = (parsed.violations ?? []).map((vio) => {
      const vehicle = vio.vehicleId ? vehicleMap.get(vio.vehicleId) : undefined;
      const officer = vio.recordedById ? userMap.get(vio.recordedById) : undefined;
      const violation = new Violation(
        vio.violationId,
        vio.violationType,
        new Date(vio.recordedAt),
        vio.location,
        vio.status,
        vio.notes,
        vehicle,
        officer instanceof SecurityOfficer ? officer : undefined
      );
      violation.setCancellationReason(vio.cancellationReason ?? '');
      if (vio.fine && vio.status === ViolationStatus.FINE_ISSUED) {
        const fine = new Fine(
          vio.fine.fineId,
          violation,
          new Date(vio.fine.issuedDate),
          'Unpaid'
        );
        fine.setAmount(vio.fine.amount);
        if (vio.fine.status === 'Paid') {
          fine.pay(vio.fine.paymentMethod || 'Online');
        }
        violation.restoreFine(fine);
      }
      return violation;
    });

    // 10. Rehydrate AccessLogs, Reports, Notifications, History, Directory
    this.accessLogs = (parsed.accessLogs ?? []).map((log) => {
      const gate = log.gateId ? gateMap.get(log.gateId) : undefined;
      const vehicle = log.vehicleId ? vehicleMap.get(log.vehicleId) : undefined;
      const entry = new AccessLog(
        log.logId,
        log.plateNumber,
        log.direction,
        log.decision,
        new Date(log.timestamp),
        gate,
        vehicle
      );
      gate?.addAccessLog(entry);
      return entry;
    });

    this.reports = (parsed.reports ?? []).map(
      (rpt) =>
        new Report(
          rpt.reportId,
          rpt.reportType,
          new Date(rpt.generatedAt),
          rpt.content
        )
    );

    this.notifications = [...(parsed.notifications ?? [])];
    this.occupancyHistory = [...(parsed.occupancyHistory ?? [])];
    this.universityDirectory = [...(parsed.universityDirectory ?? [])];
    this.persist();
  }
}
