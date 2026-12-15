import type { IAccessLogRepository } from '../interfaces';
import type { AccessLog } from '../models';
import type { ScpmsDatabase } from './ScpmsDatabase';

/**
 * AccessLogRepository (implements IAccessLogRepository)
 *
 * Persists gate entry/exit audit logs in ScpmsDatabase.
 */
export class AccessLogRepository implements IAccessLogRepository {
  constructor(private readonly db: ScpmsDatabase) {}

  public findById(logId: string): AccessLog | null {
    return this.db.accessLogs.find((l) => l.getLogId() === logId) ?? null;
  }

  public findByPlate(plateNumber: string): AccessLog[] {
    const normalized = plateNumber.trim().toUpperCase();
    return this.db.accessLogs.filter(
      (l) => l.getPlateNumber().trim().toUpperCase() === normalized
    );
  }

  public findByGate(gateId: string): AccessLog[] {
    return this.db.accessLogs.filter((l) => l.getGate()?.getGateId() === gateId);
  }

  public findAll(): AccessLog[] {
    return [...this.db.accessLogs];
  }

  public save(log: AccessLog): void {
    const idx = this.db.accessLogs.findIndex(
      (l) => l.getLogId() === log.getLogId()
    );
    if (idx >= 0) {
      this.db.accessLogs[idx] = log;
    } else {
      this.db.accessLogs.push(log);
    }
    this.db.persist();
  }
}
