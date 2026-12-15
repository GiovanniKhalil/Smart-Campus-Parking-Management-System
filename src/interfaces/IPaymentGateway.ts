/**
 * PaymentResult represents the external Payment Gateway response (UC23, FR12).
 */
export interface PaymentResult {
  success: boolean;
  transactionRef?: string;
  reason?: string;
}

/**
 * IPaymentGateway
 *
 * SOLID Principles Applied:
 * - Dependency Inversion Principle (DIP): Abstracts the external Payment Gateway secondary actor
 *   (Section 15 / Appendix A Conflict C-2: SCPMS delegates payment processing and only records Paid/Unpaid status).
 * - Open/Closed Principle (OCP): Different gateway implementations can be swapped without modifying Fine or controllers.
 */
export interface IPaymentGateway {
  processPayment(fineId: string, amount: number, method: string): PaymentResult;
}
