import { asEncryptedHex } from '@suite-common/platform-encryption';
import { asWalletDescriptor } from '@trezor/device-utils';

import {
    type ReferralActiveAccount,
    type ReferralProgram,
    type ReferralVoucher,
} from './referAFriendSchemas';
import {
    type ReferAFriendState,
    referAFriendActions,
    referAFriendInitialState,
    referAFriendReducer,
} from './referAFriendSlice';
import { type ReferralKey } from './referralKey';

const WALLET_DESCRIPTOR = asWalletDescriptor('standard');
const encryptedKey = asEncryptedHex<ReferralKey>('encrypted');

const activeAccount: ReferralActiveAccount = {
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

const vouchers: ReferralVoucher[] = [
    {
        code: 'TREF-8K2M-X9P4',
        status: 'available',
        amount: 20,
        fiatCurrency: 'USD',
        orderPaidAt: '2026-09-15T15:30:00Z',
        availableAt: '2026-10-15T00:00:00Z',
        expiresAt: '2027-10-15T00:00:00Z',
        usedAt: null,
    },
];

const reduce = (
    actions: Parameters<typeof referAFriendReducer>[1][],
    state: ReferAFriendState = referAFriendInitialState,
) => actions.reduce(referAFriendReducer, state);

const joinedState = reduce([
    referAFriendActions.setEncryptedReferralKey({
        walletDescriptor: WALLET_DESCRIPTOR,
        encryptedKey,
    }),
    referAFriendActions.accountLoaded({
        walletDescriptor: WALLET_DESCRIPTOR,
        account: activeAccount,
    }),
    referAFriendActions.vouchersLoaded({ walletDescriptor: WALLET_DESCRIPTOR, vouchers }),
]);

describe('referAFriendSlice', () => {
    it('keeps the key, the account and the vouchers in one wallet', () => {
        expect(joinedState.wallets[WALLET_DESCRIPTOR]).toEqual({
            encryptedKey,
            account: activeAccount,
            vouchers,
        });
        expect(joinedState.walletRequests[WALLET_DESCRIPTOR]?.status).toBe('loaded');
    });

    it('removes the wallet together with its request progress', () => {
        const state = reduce(
            [
                referAFriendActions.pendingActionStarted({
                    walletDescriptor: WALLET_DESCRIPTOR,
                    pendingAction: 'leave',
                }),
                referAFriendActions.removeReferralWallet({ walletDescriptor: WALLET_DESCRIPTOR }),
            ],
            joinedState,
        );

        expect(state.wallets).toEqual({});
        expect(state.walletRequests).toEqual({});
    });

    it('tracks the account loading lifecycle', () => {
        const loadingState = reduce([
            referAFriendActions.accountRequested({ walletDescriptor: WALLET_DESCRIPTOR }),
        ]);
        const loadedState = reduce(
            [referAFriendActions.vouchersLoaded({ walletDescriptor: WALLET_DESCRIPTOR, vouchers })],
            loadingState,
        );

        expect(loadingState.walletRequests[WALLET_DESCRIPTOR]?.status).toBe('loading');
        expect(loadedState.walletRequests[WALLET_DESCRIPTOR]).toEqual({
            status: 'loaded',
            error: null,
            pendingAction: null,
        });
    });

    it('forgets the account but keeps the key when the backend does not know the account', () => {
        const state = reduce(
            [
                referAFriendActions.accountRequested({ walletDescriptor: WALLET_DESCRIPTOR }),
                referAFriendActions.accountNotFound({ walletDescriptor: WALLET_DESCRIPTOR }),
            ],
            joinedState,
        );

        expect(state.wallets[WALLET_DESCRIPTOR]).toEqual({
            encryptedKey,
            account: null,
            vouchers: null,
        });
        expect(state.walletRequests[WALLET_DESCRIPTOR]).toEqual({
            status: 'loaded',
            error: null,
            pendingAction: null,
        });
    });

    it('keeps the last known data when loading fails', () => {
        const error = { message: 'offline' };
        const state = reduce(
            [
                referAFriendActions.programLoaded(program),
                referAFriendActions.programFailed(error),
                referAFriendActions.accountRequested({ walletDescriptor: WALLET_DESCRIPTOR }),
                referAFriendActions.accountFailed({ walletDescriptor: WALLET_DESCRIPTOR, error }),
            ],
            joinedState,
        );

        expect(state.program).toEqual(program);
        expect(state.programRequest).toEqual({ status: 'error', error });
        expect(state.wallets[WALLET_DESCRIPTOR]).toEqual(joinedState.wallets[WALLET_DESCRIPTOR]);
        expect(state.walletRequests[WALLET_DESCRIPTOR]).toEqual({
            status: 'error',
            error,
            pendingAction: null,
        });
    });
});
