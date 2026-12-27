import type { ApiPaymentStatus, ApiPayoutStatus } from "./request";

/** The server adds a payment once the job is finished; until then nothing is billed */
export type JobPaymentStatus = ApiPaymentStatus | "NOT_BILLED" | "CANCELLED";

/** The money side of one service request */
export interface JobPayment {
  requestId: number;
  requestCode: string;
  date: string;
  farmer: string;
  pilot: string | null;
  /** The billed amount, or the estimate while there is no payment */
  amount: number;
  isEstimate: boolean;
  /** null until the job is billed */
  payout: number | null;
  payoutStatus: ApiPayoutStatus | null;
  status: JobPaymentStatus;
}
