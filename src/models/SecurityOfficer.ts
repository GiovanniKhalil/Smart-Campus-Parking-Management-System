import type { ParkingZone } from './ParkingZone';
import type { Role } from './Role';
import { ViolationStatus } from './types';
import { User } from './User';
import type { Vehicle } from './Vehicle';
import { Violation } from './Violation';
import { Visitor } from './Visitor';
import { VisitorPermit } from './VisitorPermit';

/**
 * SecurityOfficer (Class 8 of 22 - Figure 11.1)
 *
 * Verifies vehicle authorization, records parking violations, and registers campus visitors
 * (UR5, UR9, UR10, FR8, FR9, FR11, UC17, UC18, UC21).
 *
 * OOP & SOLID Principles Applied:
 * - Inheritance & LSP: Extends abstract `User`.
 * - Encapsulation: Private `badgeNumber` with getter/setter.
 */
export class SecurityOfficer extends User {
  private badgeNumber: string;

  constructor(
    userId: string,
    universityId: string,
    fullName: string,
    email: string,
    passwordHash: string,
    isActive: boolean,
    role: Role,
    badgeNumber: string
  ) {
    super(userId, universityId, fullName, email, passwordHash, isActive, role);
    this.badgeNumber = badgeNumber;
  }

  public getBadgeNumber(): string {
    return this.badgeNumber;
  }

  public setBadgeNumber(badgeNumber: string): void {
    this.badgeNumber = badgeNumber;
  }

  /**
   * Verifies whether a vehicle plate has an active valid permit (UC18, FR9, AT-17).
   */
  public verifyVehicle(
    plateNumber: string,
    vehicles: Vehicle[] = []
  ): boolean {
    const normalized = plateNumber.trim().toUpperCase();
    if (!normalized) {
      return false;
    }
    const vehicle = vehicles.find(
      (v) => v.getPlateNumber().trim().toUpperCase() === normalized
    );
    return vehicle ? vehicle.hasValidPermit() : false;
  }

  /**
   * Records a parking violation with status Recorded (UC21, FR11, Fig 12.4, AT-20).
   */
  public recordViolation(
    plateNumber: string,
    type: string,
    notes: string,
    location: string = 'Campus Lot',
    vehicle?: Vehicle
  ): Violation {
    if (!plateNumber.trim()) {
      throw new Error('Plate number is required to record a violation.');
    }
    if (!type.trim()) {
      throw new Error('Violation type is required.');
    }
    const violation = new Violation(
      `VIO-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      type.trim(),
      new Date(),
      location,
      ViolationStatus.RECORDED,
      notes,
      vehicle,
      this
    );
    return violation;
  }

  /**
   * Registers a visitor and issues a 24-hour temporary VisitorPermit linked to one plate (BR4, UC17, AT-15).
   */
  public registerVisitor(
    name: string,
    plateNumber: string,
    phone: string = '',
    visitorZone?: ParkingZone
  ): VisitorPermit {
    if (!name.trim() || !plateNumber.trim()) {
      throw new Error('Visitor name and license plate number are required.');
    }
    const now = new Date();
    const visitor = new Visitor(
      `VIS-${now.getTime()}`,
      name.trim(),
      phone,
      plateNumber
    );
    const permit = new VisitorPermit(
      `VPRM-${now.getTime()}-${Math.floor(Math.random() * 1000)}`,
      this.badgeNumber,
      plateNumber,
      now,
      visitorZone,
      visitor
    );
    visitor.addPermit(permit);
    return permit;
  }

  public override getUserCategory(): string {
    return 'SecurityOfficer';
  }
}
