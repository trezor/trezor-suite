import { type ReferralVoucher } from './referAFriendSchemas';

export type ReferralRequestStatus = 'idle' | 'loading' | 'loaded' | 'error';

export type ReferralProgramData = {
    rewardAmount: string;
    friendDiscountPercentage: number;
    minimumOrderAmount: string;
    periodReferralLimit: number;
    periodRewardAmountLimit: string;
    cardWaitingPeriodDays: number;
    otherWaitingPeriodDays: number;
};

export type ReferralAccountLoadStatus = ReferralRequestStatus | 'keyMissing';

/**
 * - apiError: the backend could not be reached, or it failed.
 * - keyMissing: the key is not stored (web, Linux without a keyring), so the account cannot be authenticated.
 */
export type ReferralStaleDataReason = 'apiError' | 'keyMissing';

export type ReferralRewards = {
    status: ReferralAccountLoadStatus;
    fiatCurrency: string;
    totalEarnedAmount: number;
    availableVoucherCount: number;
    vouchers: ReferralVoucher[];
};

export type ReferralError = {
    message: string;
    httpStatus?: number;
    // The `error` field of the API response body, or the Connect error code.
    code?: string;
};
