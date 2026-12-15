import {
  AuthController,
  VehicleAndPermitController,
  ViolationAndReportController,
  VisitorAndGateController,
  ZoneAndOccupancyController,
} from '../controllers';
import { AccessLogRepository } from './AccessLogRepository';
import { GateControllerService } from './GateControllerService';
import { NotificationService } from './NotificationService';
import { OccupancySensorService } from './OccupancySensorService';
import { ParkingZoneRepository } from './ParkingZoneRepository';
import { PaymentGatewayService } from './PaymentGatewayService';
import { PermitRepository } from './PermitRepository';
import { PermitRequestRepository } from './PermitRequestRepository';
import { ReportRepository } from './ReportRepository';
import { ScpmsDatabase } from './ScpmsDatabase';
import { UserRepository } from './UserRepository';
import { VehicleRepository } from './VehicleRepository';
import { ViolationRepository } from './ViolationRepository';
import { VisitorRepository } from './VisitorRepository';

export { AccessLogRepository } from './AccessLogRepository';
export { GateControllerService } from './GateControllerService';
export { NotificationService } from './NotificationService';
export { OccupancySensorService } from './OccupancySensorService';
export { ParkingZoneRepository } from './ParkingZoneRepository';
export { PaymentGatewayService } from './PaymentGatewayService';
export { PermitRepository } from './PermitRepository';
export { PermitRequestRepository } from './PermitRequestRepository';
export { ReportRepository } from './ReportRepository';
export { ScpmsDatabase } from './ScpmsDatabase';
export type { SerializedDatabaseSnapshot } from './ScpmsDatabase';
export { createInitialSeedData } from './seedData';
export type {
  NotificationRecord,
  OccupancyHistoryEntry,
  SeedPayload,
  UniversityDirectoryEntry,
} from './seedData';
export { UserRepository } from './UserRepository';
export { VehicleRepository } from './VehicleRepository';
export { ViolationRepository } from './ViolationRepository';
export { VisitorRepository } from './VisitorRepository';

export interface ScpmsContext {
  db: ScpmsDatabase;
  repositories: {
    users: UserRepository;
    vehicles: VehicleRepository;
    permitRequests: PermitRequestRepository;
    permits: PermitRepository;
    zones: ParkingZoneRepository;
    violations: ViolationRepository;
    accessLogs: AccessLogRepository;
    visitors: VisitorRepository;
    reports: ReportRepository;
  };
  services: {
    notifications: NotificationService;
    paymentGateway: PaymentGatewayService;
    gateController: GateControllerService;
    occupancySensor: OccupancySensorService;
  };
  controllers: {
    auth: AuthController;
    vehiclesAndPermits: VehicleAndPermitController;
    zonesAndOccupancy: ZoneAndOccupancyController;
    visitorsAndGates: VisitorAndGateController;
    violationsAndReports: ViolationAndReportController;
  };
}

/**
 * Dependency Injection Composition Root for SCPMS.
 * Wires concrete repository/service implementations to controllers via their interfaces (DIP).
 */
export function createScpmsContext(storageKey?: string): ScpmsContext {
  const db = new ScpmsDatabase(storageKey);

  const repositories = {
    users: new UserRepository(db),
    vehicles: new VehicleRepository(db),
    permitRequests: new PermitRequestRepository(db),
    permits: new PermitRepository(db),
    zones: new ParkingZoneRepository(db),
    violations: new ViolationRepository(db),
    accessLogs: new AccessLogRepository(db),
    visitors: new VisitorRepository(db),
    reports: new ReportRepository(db),
  };

  const services = {
    notifications: new NotificationService(db),
    paymentGateway: new PaymentGatewayService(),
    gateController: new GateControllerService(db),
    occupancySensor: new OccupancySensorService(db),
  };

  const controllers = {
    auth: new AuthController(repositories.users, services.notifications, db),
    vehiclesAndPermits: new VehicleAndPermitController(
      repositories.vehicles,
      repositories.permitRequests,
      repositories.permits,
      repositories.zones,
      repositories.users,
      services.notifications
    ),
    zonesAndOccupancy: new ZoneAndOccupancyController(
      repositories.zones,
      services.occupancySensor,
      services.notifications,
      db
    ),
    visitorsAndGates: new VisitorAndGateController(
      repositories.visitors,
      repositories.permits,
      repositories.vehicles,
      repositories.zones,
      repositories.accessLogs,
      services.gateController,
      services.notifications,
      db
    ),
    violationsAndReports: new ViolationAndReportController(
      repositories.violations,
      repositories.vehicles,
      repositories.permits,
      repositories.zones,
      repositories.accessLogs,
      repositories.reports,
      services.paymentGateway,
      services.notifications
    ),
  };

  return { db, repositories, services, controllers };
}
