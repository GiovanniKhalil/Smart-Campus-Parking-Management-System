import type { IPaymentGateway, PaymentResult } from '../interfaces';

/**
 * PaymentGatewayService (implements IPaymentGateway)
 *
 * Simulates the external Payment Gateway secondary actor (FR12, UC23, AT-27).
 * Supports simulating declined payments (e.g., method === 'DECLINED' or simulateDecline flag)
 * so both successful and declined flows from AT-27 can be exercised deterministically.
 */
export class PaymentGatewayService implements IPaymentGateway {
  private forceDecline: boolean = false;

  public setForceDecline(decline: boolean): void {
    this.forceDecline = decline;
  }

  public processPayment(
    fineId: string,
    amount: number,
    method: string
  ): PaymentResult {
    const normalizedMethod = method.trim();
    if (!normalizedMethod) {
      return {
        success: false,
        reason: 'Payment method is required.',
      };
    }
    if (amount <= 0) {
      return {
        success: false,
        reason: 'Invalid fine amount.',
      };
    }
    if (
      this.forceDecline ||
      normalizedMethod.toUpperCase() === 'DECLINED' ||
      normalizedMethod.toUpperCase() === 'FAIL'
    ) {
      return {
        success: false,
        reason: 'Payment declined by external payment gateway.',
      };
    }

    return {
      success: true,
      transactionRef: `TXN-${fineId}-${Date.now()}`,
    };
  }
}
