import { type DeviceRootState, deviceInitialState } from '@suite-common/device';
import { asEncryptedHex } from '@suite-common/platform-encryption';
import { type TrezorDevice } from '@suite-common/suite-types';
import { mockSuiteDevice } from '@suite-common/suite-types/mocks';
import { type WalletDescriptor, asWalletDescriptor } from '@trezor/device-utils';

import {
    type ReferralActiveAccount,
    type ReferralProgram,
    type ReferralVoucher,
} from './referAFriendSchemas';
import {
    selectDisplayedReferralProgram,
    selectDoesReferralExistOnlyForOtherWallets,
    selectReferralAnnualRewardLimit,
    selectReferralLink,
    selectReferralProgramData,
    selectReferralRewards,
    selectReferralStaleDataReason,
    selectReferralWalletRequestStateByWalletDescriptor,
} from './referAFriendSelectors';
import {
    type ReferAFriendRootState,
    type ReferAFriendState,
    type ReferralWallet,
    type ReferralWalletRequestState,
    referAFriendInitialState,
} from './referAFriendSlice';
import { type ReferralKey } from './referralKey';

const WALLET_DESCRIPTOR = asWalletDescriptor('standard');
const OTHER_WALLET_DESCRIPTOR = asWalletDescriptor('other');
const UNKNOWN_WALLET_DESCRIPTOR = asWalletDescriptor('unknown');

const account: ReferralActiveAccount = {
    status: 'active',
    joinedAt: '2026-09-02T10:00:00Z',
    code: 'K7M2Q9WX',
    shareUrl: 'https://trezor.io/ref/K7M2Q9WX',
    redemptionCount: 12,
    redemptionLimit: 50,
    redemptionPeriodResetsAt: '2027-01-01',
};

const program: ReferralProgram = {
    fiatCurrency: 'USD',
    rewardAmount: 20,
    friendDiscountPercentage: 10,
    minimumOrderAmount: 49,
    redemptionLimit: 50,
    termsUrl: 'https://trezor.io/refer-a-friend/terms',
};

const availableVoucher: ReferralVoucher = {
    code: 'TREF-8K2M-X9P4',
    status: 'available',
    amount: 20,
    fiatCurrency: 'USD',
    orderPaidAt: '2026-09-15T15:30:00Z',
    availableAt: '2026-10-15T00:00:00Z',
    expiresAt: '2027-10-15T00:00:00Z',
    usedAt: null,
};

const joinedWallet: ReferralWallet = {
    encryptedKey: asEncryptedHex<ReferralKey>('encrypted'),
    account,
    vouchers: [availableVoucher],
};

const notJoinedWallet: ReferralWallet = { ...joinedWallet, account: null, vouchers: null };

const loadedProgram: Pick<ReferAFriendState, 'program' | 'programRequest'> = {
    program,
    programRequest: { status: 'loaded', error: null },
};

const mockWallet = (walletDescriptor: WalletDescriptor, overrides: Partial<TrezorDevice> = {}) =>
    mockSuiteDevice({
        instance: 1,
        state: { staticSessionId: `${walletDescriptor}@device-id:1` },
        ...overrides,
    });

const standardWallet = mockWallet(WALLET_DESCRIPTOR);

type CreateStateParams = Partial<ReferAFriendState> & {
    devices?: TrezorDevice[];
};

const createState = ({
    devices = [standardWallet],
    ...referAFriend
}: CreateStateParams = {}): ReferAFriendRootState & DeviceRootState => ({
    referAFriend: { ...referAFriendInitialState, ...referAFriend },
    device: { ...deviceInitialState, devices, selectedDevice: standardWallet },
});

describe(selectDisplayedReferralProgram.name, () => {
    it('returns a loaded program', () => {
        expect(selectDisplayedReferralProgram(createState(loadedProgram))).toBe(program);
    });

    it.each(['idle', 'loading', 'error'] as const)(
        'returns a cached program in status %s only for a joined wallet',
        status => {
            const cachedProgram = { program, programRequest: { status, error: null } };

            expect(
                selectDisplayedReferralProgram(
                    createState({
                        ...cachedProgram,
                        wallets: { [WALLET_DESCRIPTOR]: joinedWallet },
                    }),
                ),
            ).toBe(program);
            expect(
                selectDisplayedReferralProgram(
                    createState({
                        ...cachedProgram,
                        wallets: { [WALLET_DESCRIPTOR]: notJoinedWallet },
                    }),
                ),
            ).toBeNull();
        },
    );
});

describe(selectReferralProgramData.name, () => {
    it('returns null when the program data is not loaded', () => {
        expect(selectReferralProgramData(createState())).toBeNull();
    });

    it('returns formatted program data', () => {
        expect(selectReferralProgramData(createState(loadedProgram))).toEqual({
            rewardAmount: '$20',
            friendDiscountPercentage: 10,
            minimumOrderAmount: '$49',
            periodReferralLimit: 50,
            periodRewardAmountLimit: '$1,000',
            cardWaitingPeriodDays: 35,
            otherWaitingPeriodDays: 30,
        });
    });
});

describe(selectReferralAnnualRewardLimit.name, () => {
    it('multiplies the reward amount by the redemption limit', () => {
        expect(selectReferralAnnualRewardLimit(createState(loadedProgram))).toBe(1000);
    });

    it('returns null when the program is not loaded', () => {
        expect(selectReferralAnnualRewardLimit(createState())).toBeNull();
    });

    it('returns null when the result would be NaN', () => {
        const nanProgram = { ...loadedProgram, program: { ...program, rewardAmount: Number.NaN } };

        expect(selectReferralAnnualRewardLimit(createState(nanProgram))).toBeNull();
    });
});

describe(selectReferralLink.name, () => {
    it('returns the share URL of the joined standard wallet', () => {
        expect(
            selectReferralLink(createState({ wallets: { [WALLET_DESCRIPTOR]: joinedWallet } })),
        ).toBe(account.shareUrl);
    });

    it('returns null when the standard wallet has not joined', () => {
        expect(
            selectReferralLink(createState({ wallets: { [WALLET_DESCRIPTOR]: notJoinedWallet } })),
        ).toBeNull();
        expect(selectReferralLink(createState())).toBeNull();
    });
});

describe(selectReferralWalletRequestStateByWalletDescriptor.name, () => {
    const requestState: ReferralWalletRequestState = {
        status: 'error',
        error: { message: 'offline' },
        pendingAction: null,
    };
    const state = createState({ walletRequests: { [WALLET_DESCRIPTOR]: requestState } });

    it('returns the request state of the given wallet', () => {
        expect(selectReferralWalletRequestStateByWalletDescriptor(state, WALLET_DESCRIPTOR)).toBe(
            requestState,
        );
    });

    it('returns an idle request state for an unknown or missing wallet', () => {
        expect(
            selectReferralWalletRequestStateByWalletDescriptor(state, UNKNOWN_WALLET_DESCRIPTOR)
                .status,
        ).toBe('idle');
        expect(selectReferralWalletRequestStateByWalletDescriptor(state, null).status).toBe('idle');
    });
});

describe(selectReferralStaleDataReason.name, () => {
    const createRequestState = (
        status: ReferralWalletRequestState['status'],
    ): ReferAFriendState['walletRequests'] => ({
        [WALLET_DESCRIPTOR]: { status, error: null, pendingAction: null },
    });

    it('returns apiError when the account request failed', () => {
        const state = createState({
            ...loadedProgram,
            wallets: { [WALLET_DESCRIPTOR]: joinedWallet },
            walletRequests: createRequestState('error'),
        });

        expect(selectReferralStaleDataReason(state)).toBe('apiError');
    });

    it('returns apiError when the program request failed, even with the key missing', () => {
        const state = createState({
            program,
            programRequest: { status: 'error', error: null },
            wallets: { [WALLET_DESCRIPTOR]: joinedWallet },
            walletRequests: createRequestState('keyMissing'),
        });

        expect(selectReferralStaleDataReason(state)).toBe('apiError');
    });

    it('returns keyMissing when the key is missing', () => {
        const state = createState({
            ...loadedProgram,
            wallets: { [WALLET_DESCRIPTOR]: joinedWallet },
            walletRequests: createRequestState('keyMissing'),
        });

        expect(selectReferralStaleDataReason(state)).toBe('keyMissing');
    });

    it.each(['idle', 'loading', 'loaded'] as const)('returns null in status %s', status => {
        const state = createState({
            ...loadedProgram,
            wallets: { [WALLET_DESCRIPTOR]: joinedWallet },
            walletRequests: createRequestState(status),
        });

        expect(selectReferralStaleDataReason(state)).toBeNull();
    });

    it('returns null for a wallet that has not joined, there is no data to be stale', () => {
        const state = createState({
            program,
            programRequest: { status: 'error', error: null },
            wallets: { [WALLET_DESCRIPTOR]: notJoinedWallet },
            walletRequests: createRequestState('error'),
        });

        expect(selectReferralStaleDataReason(state)).toBeNull();
    });
});

describe(selectDoesReferralExistOnlyForOtherWallets.name, () => {
    it('returns true when another wallet descriptor has joined', () => {
        const state = createState({ wallets: { [OTHER_WALLET_DESCRIPTOR]: joinedWallet } });

        expect(selectDoesReferralExistOnlyForOtherWallets(state)).toBe(true);
    });

    it('returns true when another wallet descriptor has joined and the standard one has a key but has not joined', () => {
        const state = createState({
            wallets: {
                [WALLET_DESCRIPTOR]: notJoinedWallet,
                [OTHER_WALLET_DESCRIPTOR]: joinedWallet,
            },
        });

        expect(selectDoesReferralExistOnlyForOtherWallets(state)).toBe(true);
    });

    it('returns false when both the standard and another wallet descriptor have joined', () => {
        const state = createState({
            wallets: {
                [WALLET_DESCRIPTOR]: joinedWallet,
                [OTHER_WALLET_DESCRIPTOR]: joinedWallet,
            },
        });

        expect(selectDoesReferralExistOnlyForOtherWallets(state)).toBe(false);
    });

    it('returns false when another wallet descriptor has a key but has not joined', () => {
        const state = createState({ wallets: { [OTHER_WALLET_DESCRIPTOR]: notJoinedWallet } });

        expect(selectDoesReferralExistOnlyForOtherWallets(state)).toBe(false);
    });

    it('returns false when there are no wallets', () => {
        expect(selectDoesReferralExistOnlyForOtherWallets(createState())).toBe(false);
    });

    it('returns false when the standard wallet descriptor is not available', () => {
        const state = createState({
            wallets: { [OTHER_WALLET_DESCRIPTOR]: joinedWallet },
            devices: [],
        });

        expect(selectDoesReferralExistOnlyForOtherWallets(state)).toBe(false);
    });
});

describe(selectReferralRewards.name, () => {
    it('returns rewards computed from the program and the stored vouchers', () => {
        const vouchers: ReferralVoucher[] = [
            { ...availableVoucher, status: 'available', amount: 20 },
            { ...availableVoucher, status: 'used', usedAt: '2026-10-20T00:00:00Z', amount: 30 },
            { ...availableVoucher, status: 'expired', amount: 10 },
            { ...availableVoucher, status: 'pending', code: null, expiresAt: null, amount: 15 },
            { ...availableVoucher, status: 'canceled', amount: 5 },
        ];
        const state = createState({
            ...loadedProgram,
            wallets: { [WALLET_DESCRIPTOR]: { ...joinedWallet, vouchers } },
            walletRequests: {
                [WALLET_DESCRIPTOR]: { status: 'error', error: null, pendingAction: null },
            },
        });

        expect(selectReferralRewards(state)).toEqual({
            status: 'error',
            fiatCurrency: 'USD',
            totalEarnedAmount: 60,
            availableVoucherCount: 1,
            vouchers,
        });
    });

    it('returns no vouchers and an idle status when there is nothing stored', () => {
        expect(selectReferralRewards(createState(loadedProgram))).toEqual({
            status: 'idle',
            fiatCurrency: 'USD',
            totalEarnedAmount: 0,
            availableVoucherCount: 0,
            vouchers: [],
        });
    });

    it('returns null when the program has no data', () => {
        expect(
            selectReferralRewards(createState({ wallets: { [WALLET_DESCRIPTOR]: joinedWallet } })),
        ).toBeNull();
    });
});
