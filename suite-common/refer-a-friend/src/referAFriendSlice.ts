import { type PayloadAction, createSlice } from '@reduxjs/toolkit';

import { type EncryptedHex } from '@suite-common/platform-encryption';
import { type WalletDescriptor } from '@trezor/device-utils';

import {
    type ReferralActiveAccount,
    type ReferralProgram,
    type ReferralVoucher,
} from './referAFriendSchemas';
import {
    type ReferralAccountLoadStatus,
    type ReferralError,
    type ReferralRequestStatus,
} from './referAFriendTypes';
import { type ReferralKey } from './referralKey';

/**
 * Persisted per standard wallet descriptor: referral identity is scoped to the wallet **seed**,
 * so that standard and passphrase wallets shared the same referral account and its vouchers.
 * Since the identity comes from HD wallet, it follows the user across devices that share the same seed.
 * If a passphrase wallet is selected, the standard one must be available (discovered) in order to access the referral.
 *
 * The record is persisted for every standard wallet, even if the wallet is not remembered.
 * TODO: Tie the record to the lifecycle of the standard wallet: forget it when the wallet is ejected.
 *
 * Edge case: With `passphrase_always_on_device`, all wallets look like passhprase; Suite cannot find the standard one.
 * This case is intentionally handled same as if there was no standard wallet available.
 */
export type ReferralWallet = {
    // Null when the platform encryption is unavailable, the key then lives only in memory.
    encryptedKey: EncryptedHex<ReferralKey> | null;
    // Last known account, kept for offline display. It is set only once the account is active (joined).
    account: ReferralActiveAccount | null;
    // Last known vouchers, kept for offline display.
    vouchers: ReferralVoucher[] | null;
};

export type ReferralPendingAction = 'join' | 'deriveKey' | 'leave';

export type ReferralWalletRequestState = {
    status: ReferralAccountLoadStatus;
    error: ReferralError | null;
    pendingAction: ReferralPendingAction | null;
};

export type ReferralProgramRequestState = {
    status: ReferralRequestStatus;
    error: ReferralError | null;
};

export type ReferAFriendState = {
    settings: {
        baseUrl: string | null;
    };
    // Last known program, persisted (it is public), so that the cached account can be displayed.
    program: ReferralProgram | null;
    wallets: Record<WalletDescriptor, ReferralWallet>;
    programRequest: ReferralProgramRequestState; // API request lifecycle, kept in memory only.
    walletRequests: Record<WalletDescriptor, ReferralWalletRequestState>; // API request lifecycle, kept in memory only.
};

export type ReferAFriendRootState = {
    referAFriend: ReferAFriendState;
};

export const referAFriendPersistedKeys = [
    'settings',
    'program',
    'wallets',
] as const satisfies Array<keyof ReferAFriendState>;

export type ReferAFriendPersistedState = Pick<
    ReferAFriendState,
    (typeof referAFriendPersistedKeys)[number]
>;

const initialProgramRequestState: ReferralProgramRequestState = {
    status: 'idle',
    error: null,
};

export const referAFriendInitialState: ReferAFriendState = {
    settings: {
        baseUrl: null,
    },
    program: null,
    programRequest: initialProgramRequestState,
    wallets: {},
    walletRequests: {},
};

export const initialWalletRequestState: ReferralWalletRequestState = {
    status: 'idle',
    error: null,
    pendingAction: null,
};

const emptyWallet: ReferralWallet = {
    encryptedKey: null,
    account: null,
    vouchers: null,
};

type WalletDescriptorPayload = {
    walletDescriptor: WalletDescriptor;
};

type SetEncryptedKeyPayload = WalletDescriptorPayload & {
    encryptedKey: EncryptedHex<ReferralKey> | null;
};

type AccountLoadedPayload = WalletDescriptorPayload & {
    account: ReferralActiveAccount;
};

type VouchersLoadedPayload = WalletDescriptorPayload & {
    vouchers: ReferralVoucher[];
};

type AccountFailedPayload = WalletDescriptorPayload & {
    error: ReferralError;
};

type PendingActionStartedPayload = WalletDescriptorPayload & {
    pendingAction: ReferralPendingAction;
};

const getWallet = (state: ReferAFriendState, walletDescriptor: WalletDescriptor) => {
    state.wallets[walletDescriptor] ??= { ...emptyWallet };

    return state.wallets[walletDescriptor];
};

const getWalletRequestState = (state: ReferAFriendState, walletDescriptor: WalletDescriptor) => {
    state.walletRequests[walletDescriptor] ??= { ...initialWalletRequestState };

    return state.walletRequests[walletDescriptor];
};

const referAFriendSlice = createSlice({
    name: 'referAFriend',
    initialState: referAFriendInitialState,
    reducers: {
        setReferAFriendApiBaseUrl(
            state: ReferAFriendState,
            action: PayloadAction<{ baseUrl: string | null }>,
        ) {
            state.settings.baseUrl = action.payload.baseUrl;
            // When you switch backend, the vouchers & accounts data from the previous one are no longer valid, so clear them.
            // The keys are kept, they are not bound to the backend.
            state.program = null;
            state.programRequest = initialProgramRequestState;
            state.walletRequests = {};
            Object.values(state.wallets).forEach(wallet => {
                wallet.account = null;
                wallet.vouchers = null;
            });
        },
        setEncryptedReferralKey(
            state: ReferAFriendState,
            action: PayloadAction<SetEncryptedKeyPayload>,
        ) {
            const { walletDescriptor, encryptedKey } = action.payload;
            getWallet(state, walletDescriptor).encryptedKey = encryptedKey;
        },
        removeReferralWallet(
            state: ReferAFriendState,
            action: PayloadAction<WalletDescriptorPayload>,
        ) {
            delete state.wallets[action.payload.walletDescriptor];
            delete state.walletRequests[action.payload.walletDescriptor];
        },
        programRequested(state: ReferAFriendState) {
            state.programRequest = { status: 'loading', error: null };
        },
        programLoaded(state: ReferAFriendState, action: PayloadAction<ReferralProgram>) {
            state.program = action.payload;
            state.programRequest = { status: 'loaded', error: null };
        },
        // The last known data are kept for display.
        programFailed(state: ReferAFriendState, action: PayloadAction<ReferralError>) {
            state.programRequest = { status: 'error', error: action.payload };
        },
        accountRequested(state: ReferAFriendState, action: PayloadAction<WalletDescriptorPayload>) {
            const requestState = getWalletRequestState(state, action.payload.walletDescriptor);
            requestState.status = 'loading';
            requestState.error = null;
        },
        // The account is loaded first, the vouchers follow in a separate request.
        accountLoaded(state: ReferAFriendState, action: PayloadAction<AccountLoadedPayload>) {
            getWallet(state, action.payload.walletDescriptor).account = action.payload.account;
        },
        vouchersLoaded(state: ReferAFriendState, action: PayloadAction<VouchersLoadedPayload>) {
            const { walletDescriptor, vouchers } = action.payload;
            getWallet(state, walletDescriptor).vouchers = vouchers;
            const requestState = getWalletRequestState(state, walletDescriptor);
            requestState.status = 'loaded';
            requestState.error = null;
        },
        // The backend does not know the account, joining is offered again with the same key.
        accountNotFound(state: ReferAFriendState, action: PayloadAction<WalletDescriptorPayload>) {
            const { walletDescriptor } = action.payload;
            const wallet = getWallet(state, walletDescriptor);
            wallet.account = null;
            wallet.vouchers = null;
            const requestState = getWalletRequestState(state, walletDescriptor);
            requestState.status = 'loaded';
            requestState.error = null;
        },
        accountKeyMissing(
            state: ReferAFriendState,
            action: PayloadAction<WalletDescriptorPayload>,
        ) {
            const requestState = getWalletRequestState(state, action.payload.walletDescriptor);
            requestState.status = 'keyMissing';
            requestState.error = null;
        },
        // The last known data are kept for display.
        accountFailed(state: ReferAFriendState, action: PayloadAction<AccountFailedPayload>) {
            const requestState = getWalletRequestState(state, action.payload.walletDescriptor);
            requestState.status = 'error';
            requestState.error = action.payload.error;
        },
        pendingActionStarted(
            state: ReferAFriendState,
            action: PayloadAction<PendingActionStartedPayload>,
        ) {
            const requestState = getWalletRequestState(state, action.payload.walletDescriptor);
            requestState.pendingAction = action.payload.pendingAction;
            requestState.error = null;
        },
        pendingActionFinished(
            state: ReferAFriendState,
            action: PayloadAction<WalletDescriptorPayload>,
        ) {
            getWalletRequestState(state, action.payload.walletDescriptor).pendingAction = null;
        },
    },
});

export const referAFriendActions = referAFriendSlice.actions;
export const referAFriendReducer = referAFriendSlice.reducer;
