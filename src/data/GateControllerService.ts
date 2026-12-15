import type { IGateControllerService } from '../interfaces';
import type { ScpmsDatabase } from './ScpmsDatabase';

/**
 * GateControllerService (implements IGateControllerService)
 *
 * Simulates the external Gate Controller secondary actor (FR10, UC19, Fig 12.3).
 */
export class GateControllerService implements IGateControllerService {
  constructor(private readonly db: ScpmsDatabase) {}

  public isGateOnline(gateId: string): boolean {
    const gate = this.db.gates.find((g) => g.getGateId() === gateId);
    return gate ? gate.getIsOnline() : false;
  }

  public sendAccessCommand(
    gateId: string,
    plateNumber: string,
    allow: boolean
  ): boolean {
    const gate = this.db.gates.find((g) => g.getGateId() === gateId);
    if (!gate || !gate.getIsOnline()) {
      return false;
    }
    return gate.sendAccessCommand(plateNumber, allow);
  }
}
