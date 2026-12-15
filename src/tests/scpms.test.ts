import { beforeEach, describe, expect, it } from 'vitest';
import { createScpmsContext, type ScpmsContext } from '../data';
import {
  AccessDecision,
  AccessDirection,
  FineStatus,
  ParkingPermit,
  PermitRequestStatus,
  PermitStatus,
  PermitType,
  ViolationStatus,
  ViolationType,
  VisitorPermit,
} from '../models';

describe('SCPMS Automated Acceptance Tests (Phase 2 Section 10 & BR1–BR8)', () => {
  let ctx: ScpmsContext;

  beforeEach(() => {
    ctx = createScpmsContext(`scpms_test_${Math.random().toString(36).slice(2)}`);
    ctx.db.resetToSeedData();
  });

  // =========================================================================
  // 1. AT-05: Max 2 Vehicles Rule (BR1) & Globally Unique Plate (A6)
  // =========================================================================
  describe('AT-05: CampusMember Max 2 Vehicles Rule (BR1) & Unique Plate (A6)', () => {
    it('allows registering up to 2 vehicles, rejects a 3rd vehicle, and enforces unique plates', () => {
      const loginRes = ctx.controllers.auth.login('20256004', '123');
      expect(loginRes.success).toBe(true);
      const student = loginRes.data!;

      // Student 20256004 starts with 1 pre-registered vehicle (CAI-4821)
      expect(ctx.controllers.vehiclesAndPermits.getMemberVehicles(student.getUserId())).toHaveLength(1);

      // Register 2nd vehicle -> allowed
      const secondRes = ctx.controllers.vehiclesAndPermits.registerVehicle(student, {
        plateNumber: 'CAI-2222',
        make: 'Hyundai',
        model: 'Accent',
        color: 'Blue',
      });
      expect(secondRes.success).toBe(true);
      expect(ctx.controllers.vehiclesAndPermits.getMemberVehicles(student.getUserId())).toHaveLength(2);

      // Attempt 3rd vehicle -> rejected per BR1
      const thirdRes = ctx.controllers.vehiclesAndPermits.registerVehicle(student, {
        plateNumber: 'CAI-3333',
        make: 'Nissan',
        model: 'Sunny',
        color: 'Red',
      });
      expect(thirdRes.success).toBe(false);
      expect(thirdRes.errorCode).toBe('MAX_VEHICLES_REACHED');
      expect(ctx.controllers.vehiclesAndPermits.getMemberVehicles(student.getUserId())).toHaveLength(2);

      // Attempt duplicate plate by another CampusMember -> rejected per A6
      const faculty = ctx.controllers.auth.login('1001', '123').data!;
      const dupRes = ctx.controllers.vehiclesAndPermits.registerVehicle(faculty, {
        plateNumber: 'CAI-4821',
        make: 'Kia',
        model: 'Rio',
        color: 'Gray',
      });
      expect(dupRes.success).toBe(false);
      expect(dupRes.errorCode).toBe('DUPLICATE_PLATE');

      // Removing 2nd vehicle opens a slot again
      const removeRes = ctx.controllers.vehiclesAndPermits.removeVehicle(
        student,
        secondRes.data!.getVehicleId()
      );
      expect(removeRes.success).toBe(true);
      const replacementRes = ctx.controllers.vehiclesAndPermits.registerVehicle(student, {
        plateNumber: 'CAI-4444',
        make: 'MG',
        model: '5',
        color: 'Black',
      });
      expect(replacementRes.success).toBe(true);
      expect(ctx.controllers.vehiclesAndPermits.getMemberVehicles(student.getUserId())).toHaveLength(2);
    });
  });

  // =========================================================================
  // 2. AT-09 / AT-10: Permit Approval & Duration Rules (BR3)
  // =========================================================================
  describe('AT-09 / AT-10: Permit Approval & Duration Validity (BR3)', () => {
    it('issues Semester validity (4 months) for Student permits and Annual validity (12 months) for Faculty permits', () => {
      const student = ctx.controllers.auth.login('20256004', '123').data!;
      const admin = ctx.controllers.auth.login('admin1', '123').data!;

      // Register a 2nd student vehicle and submit a permit request for Zone A
      const vehRes = ctx.controllers.vehiclesAndPermits.registerVehicle(student, {
        plateNumber: 'CAI-7788',
        make: 'Renault',
        model: 'Logan',
        color: 'White',
      });
      expect(vehRes.success).toBe(true);

      const reqRes = ctx.controllers.vehiclesAndPermits.submitPermitRequest(
        student,
        vehRes.data!.getVehicleId(),
        'ZONE-A'
      );
      expect(reqRes.success).toBe(true);
      expect(reqRes.data!.getStatus()).toBe(PermitRequestStatus.PENDING);

      // Approve Student request -> Semester (4 months)
      const approveStudentRes = ctx.controllers.vehiclesAndPermits.reviewPermitRequest(
        admin,
        reqRes.data!.getRequestId(),
        true
      );
      expect(approveStudentRes.success).toBe(true);
      expect(approveStudentRes.data!.request.getStatus()).toBe(PermitRequestStatus.APPROVED);

      const studentPermit = approveStudentRes.data!.permit!;
      expect(studentPermit.getPermitType()).toBe(PermitType.SEMESTER);
      expect(studentPermit.getStatus()).toBe(PermitStatus.ACTIVE);
      expect(studentPermit.isValid()).toBe(true);

      const expectedStudentExpiry = new Date(studentPermit.getIssueDate().getTime());
      expectedStudentExpiry.setMonth(expectedStudentExpiry.getMonth() + 4);
      expect(studentPermit.getExpiryDate().getTime()).toBe(expectedStudentExpiry.getTime());

      // Approve pre-loaded pending Faculty request REQ-1002 -> Annual (12 months)
      const approveFacultyRes = ctx.controllers.vehiclesAndPermits.reviewPermitRequest(
        admin,
        'REQ-1002',
        true
      );
      expect(approveFacultyRes.success).toBe(true);
      expect(approveFacultyRes.data!.request.getStatus()).toBe(PermitRequestStatus.APPROVED);

      const facultyPermit = approveFacultyRes.data!.permit!;
      expect(facultyPermit.getPermitType()).toBe(PermitType.ANNUAL);
      expect(facultyPermit.getStatus()).toBe(PermitStatus.ACTIVE);
      expect(facultyPermit.isValid()).toBe(true);

      const expectedFacultyExpiry = new Date(facultyPermit.getIssueDate().getTime());
      expectedFacultyExpiry.setMonth(expectedFacultyExpiry.getMonth() + 12);
      expect(facultyPermit.getExpiryDate().getTime()).toBe(expectedFacultyExpiry.getTime());
    });
  });

  // =========================================================================
  // 3. AT-10 / AT-09: Permit Rejection Reason Enforcement (BR2)
  // =========================================================================
  describe('AT-10 / AT-09: Permit Rejection Requires Reason (BR2)', () => {
    it('fails to reject a permit request without a reason and succeeds with a valid reason', () => {
      const admin = ctx.controllers.auth.login('admin1', '123').data!;

      // Reject without reason -> fails
      const emptyReasonRes = ctx.controllers.vehiclesAndPermits.reviewPermitRequest(
        admin,
        'REQ-1002',
        false,
        '   '
      );
      expect(emptyReasonRes.success).toBe(false);
      expect(emptyReasonRes.errorCode).toBe('REASON_REQUIRED');

      const stillPending = ctx.repositories.permitRequests.findById('REQ-1002');
      expect(stillPending?.getStatus()).toBe(PermitRequestStatus.PENDING);

      // Reject with valid reason -> succeeds
      const validRejectRes = ctx.controllers.vehiclesAndPermits.reviewPermitRequest(
        admin,
        'REQ-1002',
        false,
        'Vehicle registration documents are incomplete.'
      );
      expect(validRejectRes.success).toBe(true);
      expect(validRejectRes.data!.request.getStatus()).toBe(PermitRequestStatus.REJECTED);
      expect(validRejectRes.data!.request.getRejectionReason()).toBe(
        'Vehicle registration documents are incomplete.'
      );
      expect(validRejectRes.data!.permit).toBeUndefined();
    });
  });

  // =========================================================================
  // 4. AT-15 / AT-12 / AT-13 / AT-14: Zone Capacity & Full Status (FR6/FR7/FR16)
  // =========================================================================
  describe('AT-15: Zone Capacity, Sensor Occupancy & Full Status (FR6 / FR7 / FR16)', () => {
    it('marks a parking zone as Full (0 available spaces) when occupied spaces reach capacity', () => {
      const admin = ctx.controllers.auth.login('admin1', '123').data!;

      const zoneRes = ctx.controllers.zonesAndOccupancy.createZone(admin, {
        zoneId: 'ZONE-TEST',
        zoneName: 'Zone T (Test Lot)',
        capacity: 2,
        allowedCategory: 'Student',
        createSpaces: true,
      });
      expect(zoneRes.success).toBe(true);
      const zone = zoneRes.data!;
      expect(zone.getCapacity()).toBe(2);
      expect(zone.getAvailableCount()).toBe(2);
      expect(zone.isFull()).toBe(false);

      // Occupy space 1 of 2
      const firstSensorRes = ctx.controllers.zonesAndOccupancy.updateOccupancyFromSensor(
        'TEST-S01',
        true
      );
      expect(firstSensorRes.success).toBe(true);
      expect(firstSensorRes.data!.getOccupiedCount()).toBe(1);
      expect(firstSensorRes.data!.getAvailableCount()).toBe(1);
      expect(firstSensorRes.data!.isFull()).toBe(false);

      // Occupy space 2 of 2 -> Zone reaches capacity and becomes Full
      const secondSensorRes = ctx.controllers.zonesAndOccupancy.updateOccupancyFromSensor(
        'TEST-S02',
        true
      );
      expect(secondSensorRes.success).toBe(true);
      expect(secondSensorRes.data!.getOccupiedCount()).toBe(2);
      expect(secondSensorRes.data!.getAvailableCount()).toBe(0);
      expect(secondSensorRes.data!.isFull()).toBe(true);

      // Expanding capacity immediately clears Full status
      const resizeRes = ctx.controllers.zonesAndOccupancy.updateZoneCapacity(
        admin,
        'ZONE-TEST',
        3
      );
      expect(resizeRes.success).toBe(true);
      expect(resizeRes.data!.getAvailableCount()).toBe(1);
      expect(resizeRes.data!.isFull()).toBe(false);

      // Unknown space ID is discarded and logged (AT-14)
      const invalidSensorRes = ctx.controllers.zonesAndOccupancy.updateOccupancyFromSensor(
        'INVALID-SPACE-99',
        true
      );
      expect(invalidSensorRes.success).toBe(false);
      expect(invalidSensorRes.errorCode).toBe('UNKNOWN_SPACE');
      expect(ctx.controllers.zonesAndOccupancy.getSensorErrorLogs().length).toBeGreaterThan(0);
    });
  });

  // =========================================================================
  // 5. AT-18 & AT-19: Visitor 24h Permit (BR4), Polymorphism & ANPR Gate Entry (BR7)
  // =========================================================================
  describe('AT-18 & AT-19: Visitor 24h Permit, Polymorphism & ANPR Gate Entry (BR4 / BR7)', () => {
    it('issues a 24h VisitorPermit, rejects duplicates, demonstrates polymorphism, and controls ANPR gate access', () => {
      const officer = ctx.controllers.auth.login('sec1', '123').data!;

      // Issue 24-hour VisitorPermit linked to one plate
      const visitorRes = ctx.controllers.visitorsAndGates.registerVisitorAndIssuePermit(
        officer,
        {
          fullName: 'Mona Samir',
          phone: '01099887766',
          plateNumber: 'ALX-5501',
          zoneId: 'ZONE-V',
        }
      );
      expect(visitorRes.success).toBe(true);

      const { permit: visitorPermit } = visitorRes.data!;
      expect(visitorPermit).toBeInstanceOf(VisitorPermit);
      expect(visitorPermit.getPermitType()).toBe(PermitType.TEMPORARY);
      expect(visitorPermit.getValidityHours()).toBe(24);
      expect(visitorPermit.getPlateNumber()).toBe('ALX-5501');
      expect(visitorPermit.isValid()).toBe(true);

      const durationHours =
        (visitorPermit.getExpiryDate().getTime() - visitorPermit.getIssueDate().getTime()) /
        (1000 * 60 * 60);
      expect(durationHours).toBe(24);

      // Duplicate active visitor permit for same plate is rejected
      const dupVisitorRes = ctx.controllers.visitorsAndGates.registerVisitorAndIssuePermit(
        officer,
        {
          fullName: 'Mona Samir Duplicate',
          phone: '01099887766',
          plateNumber: 'ALX-5501',
          zoneId: 'ZONE-V',
        }
      );
      expect(dupVisitorRes.success).toBe(false);
      expect(dupVisitorRes.errorCode).toBe('DUPLICATE_VISITOR_PERMIT');

      // Polymorphism check: ParkingPermit vs VisitorPermit via ParkingPermit reference
      const expiredIssueDate = new Date(Date.now() - 25 * 60 * 60 * 1000);
      const expiredVisitorPermit: ParkingPermit = new VisitorPermit(
        'VPRM-EXP',
        'BADGE-SEC-01',
        'OLD-1111',
        expiredIssueDate
      );
      expect(expiredVisitorPermit.isValid()).toBe(false);

      // ANPR Gate Entry: Valid regular permit (CAI-4821 @ GATE-A) -> GRANTED
      const logCountBefore = ctx.controllers.visitorsAndGates.getAccessLogs().length;
      const grantRegularRes = ctx.controllers.visitorsAndGates.authorizeGateEntry(
        'CAI-4821',
        'GATE-A',
        AccessDirection.ENTRY
      );
      expect(grantRegularRes.success).toBe(true);
      expect(grantRegularRes.data!.decision).toBe(AccessDecision.GRANTED);
      expect(grantRegularRes.data!.log.getDecision()).toBe(AccessDecision.GRANTED);

      // ANPR Gate Entry: Valid visitor 24h permit (ALX-5501 @ GATE-V) -> GRANTED + InsideCampus transition
      const grantVisitorRes = ctx.controllers.visitorsAndGates.authorizeGateEntry(
        'ALX-5501',
        'GATE-V',
        AccessDirection.ENTRY
      );
      expect(grantVisitorRes.success).toBe(true);
      expect(grantVisitorRes.data!.decision).toBe(AccessDecision.GRANTED);
      const updatedVisitorPermit = ctx.repositories.permits.findById(visitorPermit.getPermitId());
      expect(updatedVisitorPermit?.getStatus()).toBe(PermitStatus.INSIDE_CAMPUS);

      // ANPR Gate Entry: Unregistered plate -> DENIED + logged + Security alert
      const denyUnknownRes = ctx.controllers.visitorsAndGates.authorizeGateEntry(
        'ZZZ-9999',
        'GATE-A',
        AccessDirection.ENTRY
      );
      expect(denyUnknownRes.success).toBe(true);
      expect(denyUnknownRes.data!.decision).toBe(AccessDecision.DENIED);
      expect(denyUnknownRes.data!.log.getDecision()).toBe(AccessDecision.DENIED);

      // ANPR Gate Entry: Wrong zone (CAI-4821 for Zone A attempting Zone B gate) -> DENIED (BR7)
      const denyWrongZoneRes = ctx.controllers.visitorsAndGates.authorizeGateEntry(
        'CAI-4821',
        'GATE-B',
        AccessDirection.ENTRY
      );
      expect(denyWrongZoneRes.success).toBe(true);
      expect(denyWrongZoneRes.data!.decision).toBe(AccessDecision.DENIED);
      expect(denyWrongZoneRes.data!.reason).toContain('Wrong Zone');

      // ANPR Gate Entry: Revoked permit -> DENIED
      const admin = ctx.controllers.auth.login('admin1', '123').data!;
      ctx.controllers.vehiclesAndPermits.revokePermit(admin, 'PRM-1001', 'Policy breach');
      const denyRevokedRes = ctx.controllers.visitorsAndGates.authorizeGateEntry(
        'CAI-4821',
        'GATE-A',
        AccessDirection.ENTRY
      );
      expect(denyRevokedRes.success).toBe(true);
      expect(denyRevokedRes.data!.decision).toBe(AccessDecision.DENIED);

      // All 5 gate attempts logged in AccessLog & Security Officer alerted on denials
      expect(ctx.controllers.visitorsAndGates.getAccessLogs().length).toBe(logCountBefore + 5);
      const securityAlerts = ctx.services.notifications
        .getAllNotifications()
        .filter((n) => n.recipientType === 'SECURITY_OFFICER');
      expect(securityAlerts.length).toBeGreaterThanOrEqual(3);
    });
  });

  // =========================================================================
  // 6. AT-21 & AT-22 & AT-27: Violation Confirmation, Fixed Fines (BR5) & Payment
  // =========================================================================
  describe('AT-21 & AT-22: Violation Confirmation, Fixed BR5 Fines & Fine Payment', () => {
    it('enforces exact BR5 fixed fines (200/100/300 EGP), handles payment success/decline, and supports cancellation', () => {
      const officer = ctx.controllers.auth.login('sec1', '123').data!;
      const admin = ctx.controllers.auth.login('admin1', '123').data!;
      const student = ctx.controllers.auth.login('20256004', '123').data!;

      // Record all 3 BR5 violation types on CAI-4821
      const vNoPermit = ctx.controllers.violationsAndReports.recordViolation(officer, {
        plateNumber: 'CAI-4821',
        violationType: ViolationType.NO_PERMIT,
        location: 'Zone B',
        notes: 'No permit displayed.',
      });
      const vWrongZone = ctx.controllers.violationsAndReports.recordViolation(officer, {
        plateNumber: 'CAI-4821',
        violationType: ViolationType.WRONG_ZONE,
        location: 'Zone V',
        notes: 'Student parked in Visitor zone.',
      });
      const vBlocking = ctx.controllers.violationsAndReports.recordViolation(officer, {
        plateNumber: 'CAI-4821',
        violationType: ViolationType.BLOCKING_ROAD,
        location: 'Main Gate Lane',
        notes: 'Blocking emergency lane.',
      });
      const vForCancel = ctx.controllers.violationsAndReports.recordViolation(officer, {
        plateNumber: 'CAI-4821',
        violationType: ViolationType.WRONG_ZONE,
        location: 'Zone B',
        notes: 'Recorded by mistake.',
      });

      expect(vNoPermit.success).toBe(true);
      expect(vWrongZone.success).toBe(true);
      expect(vBlocking.success).toBe(true);
      expect(vForCancel.success).toBe(true);

      // Confirm each violation and verify exact fixed fine amounts (BR5)
      const cNoPermit = ctx.controllers.violationsAndReports.reviewViolation(
        admin,
        vNoPermit.data!.getViolationId(),
        true
      );
      expect(cNoPermit.success).toBe(true);
      expect(cNoPermit.data!.violation.getStatus()).toBe(ViolationStatus.FINE_ISSUED);
      expect(cNoPermit.data!.fine!.getAmount()).toBe(200);
      expect(cNoPermit.data!.fine!.getStatus()).toBe(FineStatus.UNPAID);

      const cWrongZone = ctx.controllers.violationsAndReports.reviewViolation(
        admin,
        vWrongZone.data!.getViolationId(),
        true
      );
      expect(cWrongZone.success).toBe(true);
      expect(cWrongZone.data!.fine!.getAmount()).toBe(100);
      expect(cWrongZone.data!.fine!.getStatus()).toBe(FineStatus.UNPAID);

      const cBlocking = ctx.controllers.violationsAndReports.reviewViolation(
        admin,
        vBlocking.data!.getViolationId(),
        true
      );
      expect(cBlocking.success).toBe(true);
      expect(cBlocking.data!.fine!.getAmount()).toBe(300);
      expect(cBlocking.data!.fine!.getStatus()).toBe(FineStatus.UNPAID);

      // Payment Gateway decline leaves fine Unpaid
      const fineToPay = cNoPermit.data!.fine!;
      const declinedPayRes = ctx.controllers.violationsAndReports.payFine(
        student,
        fineToPay.getFineId(),
        'DECLINED'
      );
      expect(declinedPayRes.success).toBe(false);
      expect(declinedPayRes.errorCode).toBe('PAYMENT_DECLINED');
      expect(fineToPay.getStatus()).toBe(FineStatus.UNPAID);
      expect(fineToPay.isPaid()).toBe(false);

      // Successful Payment Gateway transaction sets fine status to Paid (UC23 / AT-27)
      const paidRes = ctx.controllers.violationsAndReports.payFine(
        student,
        fineToPay.getFineId(),
        'Credit Card'
      );
      expect(paidRes.success).toBe(true);
      expect(paidRes.data!.getStatus()).toBe(FineStatus.PAID);
      expect(paidRes.data!.isPaid()).toBe(true);

      // Cancelling a violation without a reason fails; cancelling with a reason succeeds with no fine (AT-22)
      const cancelNoReason = ctx.controllers.violationsAndReports.reviewViolation(
        admin,
        vForCancel.data!.getViolationId(),
        false,
        ''
      );
      expect(cancelNoReason.success).toBe(false);
      expect(cancelNoReason.errorCode).toBe('REASON_REQUIRED');

      const cancelWithReason = ctx.controllers.violationsAndReports.reviewViolation(
        admin,
        vForCancel.data!.getViolationId(),
        false,
        'Plate misread by officer.'
      );
      expect(cancelWithReason.success).toBe(true);
      expect(cancelWithReason.data!.violation.getStatus()).toBe(ViolationStatus.CANCELLED);
      expect(cancelWithReason.data!.violation.getFine()).toBeNull();
    });
  });

  // =========================================================================
  // 7. Bonus Integrity Check: RBAC (BR8 / AT-25) & JSON Database Persistence
  // =========================================================================
  describe('AT-25 & Persistence: RBAC Enforcement & JSON Export/Import', () => {
    it('blocks unauthorized role actions and round-trips database state via JSON export/import', () => {
      const student = ctx.controllers.auth.login('20256004', '123').data!;

      // Student cannot review permit requests or confirm violations (FR15 / AT-25)
      const forbiddenReview = ctx.controllers.vehiclesAndPermits.reviewPermitRequest(
        student,
        'REQ-1002',
        true
      );
      expect(forbiddenReview.success).toBe(false);
      expect(forbiddenReview.errorCode).toBe('FORBIDDEN');

      // JSON round-trip preserves changes across fresh context
      ctx.controllers.vehiclesAndPermits.registerVehicle(student, {
        plateNumber: 'GIZ-9090',
        make: 'BYD',
        model: 'F3',
        color: 'Silver',
      });
      const exportedJson = ctx.db.exportDatabaseJson();

      const freshCtx = createScpmsContext(`scpms_import_${Math.random().toString(36).slice(2)}`);
      freshCtx.db.importDatabaseJson(exportedJson);
      expect(freshCtx.repositories.vehicles.findByPlate('GIZ-9090')).not.toBeNull();
    });
  });
});
