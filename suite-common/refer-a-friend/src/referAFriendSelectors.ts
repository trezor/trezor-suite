import { type DeviceRootState, selectStandardWalletDescriptor } from '@suite-common/device';
import { type WalletDescriptor } from '@trezor/device-utils';
import { createWeakMapSelector } from '@trezor/redux-utils';
import { isNotNull } from '@trezor/utils';

import {
    VOUCHER_WAITING_PERIOD_DAYS_CARD,
    VOUCHER_WAITING_PERIOD_DAYS_OTHER,
} from './referAFriendConstants';
import { type ReferralProgram } from './referAFriendSchemas';
import {
    type ReferAFriendRootState,
    type ReferAFriendState,
    type ReferralWallet,
    type ReferralWalletRequestState,
    initialWalletRequestState,
} from './referAFriendSlice';
import {
    type ReferralProgramData,
    type ReferralRewards,
    type ReferralStaleDataReason,
} from './referAFriendTypes';
import { getReferAFriendApiDefaultUrl } from './referAFriendUrl';
import { createFormatAmount } from './utils';

const createMemoizedSelector = createWeakMapSelector.withTypes<ReferAFriendRootState>();

const createMemoizedSelectorWithDevice = createWeakMapSelector.withTypes<
    ReferAFriendRootState & DeviceRootState
>();

export const selectReferAFriendSettings = (state: ReferAFriendRootState) =>
    state.referAFriend.settings;

export const selectReferAFriendWallets = (state: ReferAFriendRootState) =>
    state.referAFriend.wallets;

const selectReferAFriendWalletRequests = (state: ReferAFriendRootState) =>
    state.referAFriend.walletRequests;

export const selectReferralProgram = (state: ReferAFriendRootState) => state.referAFriend.program;

export const selectReferralProgramRequest = (state: ReferAFriendRootState) =>
    state.referAFriend.programRequest;

const getWallet = (
    wallets: ReferAFriendState['wallets'],
    walletDescriptor: WalletDescriptor | null,
): ReferralWallet | null =>
    walletDescriptor === null ? null : (wallets[walletDescriptor] ?? null);

const getWalletRequestState = (
    walletRequests: ReferAFriendState['walletRequests'],
    walletDescriptor: WalletDescriptor | null,
): ReferralWalletRequestState =>
    (walletDescriptor === null ? undefined : walletRequests[walletDescriptor]) ??
    initialWalletRequestState;

// The account is stored only once it is active on the backend, so it indicates that the wallet has joined.
const getIsJoined = (wallet: ReferralWallet | null | undefined) =>
    wallet !== null && wallet !== undefined && wallet.account !== null;

export const selectReferralWalletByWalletDescriptor = createMemoizedSelector(
    [
        selectReferAFriendWallets,
        (_state, walletDescriptor: WalletDescriptor | null) => walletDescriptor,
    ],
    getWallet,
);

export const selectReferralWallet = createMemoizedSelectorWithDevice(
    [selectReferAFriendWallets, selectStandardWalletDescriptor],
    getWallet,
);

export const selectIsReferralJoinedByWalletDescriptor = createMemoizedSelector(
    [selectReferralWalletByWalletDescriptor],
    getIsJoined,
);

export const selectIsReferralJoined = createMemoizedSelectorWithDevice(
    [selectReferralWallet],
    getIsJoined,
);

export const selectReferralLink = createMemoizedSelectorWithDevice(
    [selectReferralWallet],
    wallet => wallet?.account?.shareUrl ?? null,
);

export const selectEncryptedReferralKeyByWalletDescriptor = createMemoizedSelector(
    [selectReferralWalletByWalletDescriptor],
    wallet => wallet?.encryptedKey ?? null,
);

export const selectReferralWalletRequestStateByWalletDescriptor = createMemoizedSelector(
    [
        selectReferAFriendWalletRequests,
        (_state, walletDescriptor: WalletDescriptor | null) => walletDescriptor,
    ],
    getWalletRequestState,
);

export const selectReferralWalletRequestState = createMemoizedSelectorWithDevice(
    [selectReferAFriendWalletRequests, selectStandardWalletDescriptor],
    getWalletRequestState,
);

/**
 * The cached program is used only to display the cached account of a joined wallet.
 * Joining is the consent to the program terms, so it requires a freshly loaded program.
 */
export const selectDisplayedReferralProgram = createMemoizedSelectorWithDevice(
    [selectReferralProgram, selectReferralProgramRequest, selectIsReferralJoined],
    (program, programRequest, isJoined): ReferralProgram | null =>
        programRequest.status === 'loaded' || isJoined ? program : null,
);

export const selectReferralAnnualRewardLimit = createMemoizedSelectorWithDevice(
    [selectDisplayedReferralProgram],
    (program): number | null => {
        if (program === null) return null;

        const limit = program.rewardAmount * program.redemptionLimit;

        return Number.isNaN(limit) ? null : limit;
    },
);

export const selectReferralProgramData = createMemoizedSelectorWithDevice(
    [selectDisplayedReferralProgram],
    (program): ReferralProgramData | null => {
        if (program === null) {
            return null;
        }

        const {
            fiatCurrency,
            rewardAmount,
            friendDiscountPercentage,
            minimumOrderAmount,
            redemptionLimit,
        } = program;
        const formatAmount = createFormatAmount(fiatCurrency);

        return {
            rewardAmount: formatAmount(rewardAmount),
            friendDiscountPercentage,
            minimumOrderAmount: formatAmount(minimumOrderAmount),
            periodReferralLimit: redemptionLimit,
            periodRewardAmountLimit: formatAmount(redemptionLimit * rewardAmount),
            cardWaitingPeriodDays: VOUCHER_WAITING_PERIOD_DAYS_CARD,
            otherWaitingPeriodDays: VOUCHER_WAITING_PERIOD_DAYS_OTHER,
        };
    },
);

/**
 * Why the displayed data of a joined wallet may be outdated. A failed request takes precedence over the missing key.
 */
export const selectReferralStaleDataReason = createMemoizedSelectorWithDevice(
    [selectReferralProgramRequest, selectReferralWallet, selectReferralWalletRequestState],
    (programRequest, wallet, requestState): ReferralStaleDataReason | null => {
        if (!getIsJoined(wallet)) return null;

        if (programRequest.status === 'error' || requestState.status === 'error') return 'apiError';

        if (requestState.status === 'keyMissing') return 'keyMissing';

        return null;
    },
);

/**
 * Whether a referral account is confirmed to exist for a different wallet descriptor (i.e. another wallet backup,
 * typically another Trezor), but not for the standard wallet of the selected device.
 * False when the standard wallet descriptor is not available, since the comparison is not possible.
 */
export const selectDoesReferralExistOnlyForOtherWallets = createMemoizedSelectorWithDevice(
    [selectReferAFriendWallets, selectStandardWalletDescriptor],
    (wallets, standardWalletDescriptor) =>
        standardWalletDescriptor !== null &&
        !getIsJoined(wallets[standardWalletDescriptor]) &&
        Object.entries(wallets).some(
            ([walletDescriptor, wallet]) =>
                walletDescriptor !== standardWalletDescriptor && getIsJoined(wallet),
        ),
);

export const selectReferralRewards = createMemoizedSelectorWithDevice(
    [selectDisplayedReferralProgram, selectReferralWallet, selectReferralWalletRequestState],
    (program, wallet, requestState): ReferralRewards | null => {
        if (program === null) {
            return null;
        }

        const vouchers = wallet?.vouchers ?? [];

        return {
            status: requestState.status,
            fiatCurrency: program.fiatCurrency,
            totalEarnedAmount: vouchers
                .filter(({ status }) => status !== 'pending' && status !== 'canceled')
                .reduce((totalAmount, voucher) => totalAmount + voucher.amount, 0),
            availableVoucherCount: vouchers.filter(({ status }) => status === 'available').length,
            vouchers,
        };
    },
);

export const selectReferAFriendApiCustomUrl = (state: ReferAFriendRootState) => {
    const { baseUrl } = state.referAFriend.settings;

    return isNotNull(baseUrl) && baseUrl.trim() !== '' ? baseUrl : null;
};

export const selectReferAFriendApiUrl = (state: ReferAFriendRootState, isTorEnabled: boolean) =>
    selectReferAFriendApiCustomUrl(state) ?? getReferAFriendApiDefaultUrl({ isTorEnabled });

// This could be in suite-common/device, but the selector name and location intentionally carries semantics for Refer a Friend.
export const selectIsReferralWalletDescriptorAvailable = (state: DeviceRootState): boolean =>
    selectStandardWalletDescriptor(state) !== null;
