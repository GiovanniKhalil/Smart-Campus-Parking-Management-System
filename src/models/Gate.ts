import type { AccessLog } from './AccessLog';
import type { ParkingZone } from './ParkingZone';

/**
 * Gate (Class 17 of 22 - Figure 11.1)
 *
 * Represents a physical campus entrance/exit gate controlled by SCPMS (FR10, UC19, Fig 12.3).
 * Participates in Aggregation with ParkingZone (ParkingZone o-- Gate).
 *
 * OOP & SOLID Principles Applied:
 * - Encapsulation: Private hardware details (gateId, location, controllerAddress) with getters/setters.
 * - Single Responsibility Principle (SRP): Models gate state and access command dispatching.
 */
export class Gate {
  private gateId: string;
  private location: string;
  private controllerAddress: string;
  private zone?: ParkingZone;
  private accessLogs: AccessLog[] = [];
  private isOnline: boolean = true;

  constructor(
    gateId: string,
    location: string,
    controllerAddress: string,
    zone?: ParkingZone,
    isOnline: boolean = true
  ) {
    this.gateId = gateId;
    this.location = location;
    this.controllerAddress = controllerAddress;
    this.zone = zone;
    this.isOnline = isOnline;
  }

  public getGateId(): string {
    return this.gateId;
  }

  public setGateId(gateId: string): void {
    this.gateId = gateId;
  }

  public getLocation(): string {
    return this.location;
  }

  public setLocation(location: string): void {
    this.location = location;
  }

  public getControllerAddress(): string {
    return this.controllerAddress;
  }

  public setControllerAddress(controllerAddress: string): void {
    this.controllerAddress = controllerAddress;
  }

  public getZone(): ParkingZone | undefined {
    return this.zone;
  }

  public setZone(zone: ParkingZone | undefined): void {
    this.zone = zone;
  }

  public getAccessLogs(): AccessLog[] {
    return [...this.accessLogs];
  }

  public addAccessLog(log: AccessLog): void {
    this.accessLogs.push(log);
  }

  public getIsOnline(): boolean {
    return this.isOnline;
  }

  public setIsOnline(isOnline: boolean): void {
    this.isOnline = isOnline;
  }

  /**
   * Sends an open (allow = true) or deny (allow = false) command to the gate controller (FR10, Fig 12.3).
   * Returns true if the command was acknowledged (gate is online and plate is non-empty when allowing).
   */
  public sendAccessCommand(plateNumber: string, allow: boolean): boolean {
    if (!this.isOnline || !this.controllerAddress.trim()) {
      return false;
    }
    if (allow && !plateNumber.trim()) {
      return false;
    }
    return allow;
  }
}
