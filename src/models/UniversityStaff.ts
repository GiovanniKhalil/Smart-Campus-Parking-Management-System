import { CampusMember } from './CampusMember';
import type { ParkingZone } from './ParkingZone';
import type { Role } from './Role';
import { Visitor } from './Visitor';
import { VisitorPermit } from './VisitorPermit';

/**
 * UniversityStaff (Class 6 of 22 - Figure 11.1)
 *
 * Concrete specialization of CampusMember that is also authorized to register visitors
 * and issue 24-hour temporary VisitorPermits (UR3, FR8, BR4, UC17).
 *
 * OOP & SOLID Principles Applied:
 * - Inheritance & OCP: Extends CampusMember with staff-specific `registerVisitor()` capability.
 * - Encapsulation: Private `staffId` and `unit` with getters/setters.
 */
export class UniversityStaff extends CampusMember {
  private staffId: string;
  private unit: string;

  constructor(
    userId: string,
    universityId: string,
    fullName: string,
    email: string,
    passwordHash: string,
    isActive: boolean,
    role: Role,
    staffId: string,
    unit: string
  ) {
    super(userId, universityId, fullName, email, passwordHash, isActive, role);
    this.staffId = staffId;
    this.unit = unit;
  }

  public getStaffId(): string {
    return this.staffId;
  }

  public setStaffId(staffId: string): void {
    this.staffId = staffId;
  }

  public getUnit(): string {
    return this.unit;
  }

  public setUnit(unit: string): void {
    this.unit = unit;
  }

  /**
   * Registers a visitor and issues a 24-hour temporary VisitorPermit linked to one plate (BR4, UC17).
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
      this.universityId,
      plateNumber,
      now,
      visitorZone,
      visitor
    );
    visitor.addPermit(permit);
    return permit;
  }

  public override getUserCategory(): string {
    return 'UniversityStaff';
  }
}
