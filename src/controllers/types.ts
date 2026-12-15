/**
 * Shared response envelope for all SCPMS MVC Controllers.
 */
export interface ControllerResult<T> {
  success: boolean;
  data?: T;
  message: string;
  errorCode?: string;
}

export function ok<T>(data: T, message: string): ControllerResult<T> {
  return { success: true, data, message };
}

export function fail<T = never>(
  message: string,
  errorCode?: string
): ControllerResult<T> {
  return { success: false, message, errorCode };
}
