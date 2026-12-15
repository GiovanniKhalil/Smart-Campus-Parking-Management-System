/**
 * Shared Domain Types, Enums, and Business Rule Constants for SCPMS
 * Derived from Phase 2 Analysis & Modeling (Section 11 - Fig 11.1, Section 14, and Business Rules BR1–BR8).
 *
 * SOLID Principle: Single Responsibility Principle (SRP)
 * Centralizes domain constants, business-rule enumerations, and status definitions
 * so model classes stay focused on behavior and state encapsulation.
 */

export enum PermitType {
  SEMESTER = 'Semester',
  ANNUAL = 'Annual',
  TEMPORARY = 'Temporary',
}

export enum PermitStatus {
  ACTIVE = 'Active',
  INSIDE_CAMPUS = 'InsideCampus',
  EXPIRED = 'Expired',
  REVOKED = 'Revoked',
}

export enum PermitRequestStatus {
  PENDING = 'Pending',
  APPROVED = 'Approved',
  REJECTED = 'Rejected',
}

export enum ViolationType {
  NO_PERMIT = 'No Permit',
  WRONG_ZONE = 'Wrong Zone',
  BLOCKING_ROAD = 'Blocking Road',
}

export enum ViolationStatus {
  RECORDED = 'Recorded',
  FINE_ISSUED = 'FineIssued',
  CANCELLED = 'Cancelled',
}

export enum FineStatus {
  UNPAID = 'Unpaid',
  PAID = 'Paid',
}

export enum AccessDirection {
  ENTRY = 'ENTRY',
  EXIT = 'EXIT',
}

export enum AccessDecision {
  GRANTED = 'GRANTED',
  DENIED = 'DENIED',
}

export enum ReportType {
  OCCUPANCY = 'occupancy',
  PERMITS = 'permits',
  VIOLATIONS = 'violations',
}

/**
 * Business Rules Constants (Phase 2 BR1–BR8)
 */
export const BUSINESS_RULES = {
  /** BR1: A Campus Member may register at most 2 vehicles. */
  MAX_VEHICLES_PER_MEMBER: 2,

  /** BR2: A permit request pending more than 3 working days is flagged overdue. */
  OVERDUE_REQUEST_WORKING_DAYS: 3,

  /** BR3: Semester permits expire in 4 months (~1 semester); Annual permits expire in 12 months. */
  SEMESTER_DURATION_MONTHS: 4,
  ANNUAL_DURATION_MONTHS: 12,

  /** BR4: Visitor temporary permits are valid for exactly 24 hours and linked to one plate. */
  VISITOR_PERMIT_VALIDITY_HOURS: 24,

  /** BR5: Fixed fine amounts in EGP by violation type. */
  FINE_AMOUNTS_EGP: {
    NO_PERMIT: 200,
    WRONG_ZONE: 100,
    BLOCKING_ROAD: 300,
  } as const,
} as const;
