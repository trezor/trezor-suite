import { type DeviceRootState, deviceInitialState } from '@suite-common/device';
import { type TrezorDevice } from '@suite-common/suite-types';
import { mockSuiteDevice } from '@suite-common/suite-types/mocks';
import { type TestCompositionStore, createTestCompositionRoot } from '@suite-common/test-utils';
import { type YieldFlowResolvedData } from '@suite-common/wallet-core';
import { type FormState } from '@suite-common/wallet-types';
import { mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { type NativeAnalyticsDep } from '@suite-native/analytics';
import { mockNativeAnalytics } from '@suite-native/analytics/mocks';
import TrezorConnect from '@trezor/connect';
import { type PrecomposedTransactionFinal } from '@trezor/network-module-suite-common-types';
import { asNetworkSymbol } from '@trezor/network-module-types';
import { type WithServices } from '@trezor/redux-utils';

import { signWrappedNativeTokenThunk } from './wrappedNativeTokenThunks';
import {
    type SignYieldApprovalThunkDeps,
    signYieldApprovalThunk,
} from '../yield/yieldApprovalThunks';
import { signYieldClaimReviewThunk } from '../yield/yieldClaimThunks';
import {
    type SignYieldActionReviewThunkState,
    signYieldActionReviewThunk,
} from '../yield/yieldTransactionThunks';

jest.mock('@suite-common/wallet-core', () => ({
    ...jest.requireActual('@suite-common/wallet-core'),
    selectAddressDisplayType: () => 'original',
    isYieldSupported: () => true,
    isWrappedNativeFlowSupported: () => true,
    selectYieldSession: (_state: unknown, flowType: string) => ({
        action: {
            review: {
                type: flowType,
                amount: '1',
                rewards: [],
                unsignedTransaction: { gasLimit: '21000', gasPrice: '1' },
            },
        },
    }),
}));
jest.mock('@suite-common/earn-stablecoin', () => ({
    ...jest.requireActual('@suite-common/earn-stablecoin'),
    buildStablecoinYieldTransactionReview: () => ({
        formState: {},
        precomposedTransaction: {},
        transactionForSigning: {},
    }),
    buildClaimTransactionReview: () => ({
        formState: {},
        precomposedTransaction: {},
        transactionForSigning: {},
        availableRewards: [],
    }),
}));

const account = mockWalletAccount({
    symbol: asNetworkSymbol('eth'),
    deviceState: '1stTestnetAddress@device_a:0',
});
const token = { networkSymbol: account.symbol, symbol: 'eth', decimals: 18, contractAddress: null };
const flowData = { account, token } as unknown as YieldFlowResolvedData;

const accountWalletState = { staticSessionId: account.deviceState };
const connectedDevice = { connected: true, available: true } as const;

const signApprovalOnDevice = jest.fn();
const signOnDevice = jest.spyOn(TrezorConnect, 'ethereumSignTransaction');

type SigningState = SignYieldActionReviewThunkState & DeviceRootState;
type SigningDeps = WithServices<NativeAnalyticsDep> & SignYieldApprovalThunkDeps;
type SigningStore = TestCompositionStore<SigningState, SigningDeps>;

const signers = [
    {
        flow: 'deposit',
        signingCall: signOnDevice,
        sign: (store: SigningStore) =>
            store.dispatch(
                signYieldActionReviewThunk({ flowData, flowKey: 'flow', flowType: 'deposit' }),
            ),
    },
    {
        flow: 'withdraw',
        signingCall: signOnDevice,
        sign: (store: SigningStore) =>
            store.dispatch(
                signYieldActionReviewThunk({
                    flowData,
                    flowKey: 'flow',
                    flowType: 'withdraw',
                    operation: 'withdraw',
                }),
            ),
    },
    {
        flow: 'claim',
        signingCall: signOnDevice,
        sign: (store: SigningStore) =>
            store.dispatch(signYieldClaimReviewThunk({ account, flowKey: 'flow' })),
    },
    {
        flow: 'wrap and unwrap',
        signingCall: signOnDevice,
        sign: (store: SigningStore) =>
            store.dispatch(
                signWrappedNativeTokenThunk({
                    account,
                    token,
                    amount: '1',
                    unsignedTransaction: '{}',
                }),
            ),
    },
    {
        flow: 'approve and revoke',
        signingCall: signApprovalOnDevice,
        sign: (store: SigningStore) =>
            store.dispatch(
                signYieldApprovalThunk({
                    formState: {} as FormState,
                    precomposedTransaction: { type: 'final' } as PrecomposedTransactionFinal,
                    selectedAccount: account,
                }),
            ),
    },
];

const createStore = (selectedDevice: TrezorDevice) =>
    createTestCompositionRoot<SigningDeps, SigningState>({
        preloadedState: { device: { ...deviceInitialState, selectedDevice } },
        services: () => ({
            analytics: mockNativeAnalytics(),
            networks: { signTransaction: signApprovalOnDevice },
        }),
    }).services.store;

const deviceError = {
    error: 'sign-transaction-failed',
    errorCode: 'Device_Disconnected',
    message: 'disconnected',
} as const;

beforeEach(() => {
    jest.clearAllMocks();
    signOnDevice.mockResolvedValue({
        success: false,
        error: { code: deviceError.errorCode, message: deviceError.message },
    });
    signApprovalOnDevice.mockResolvedValue({ success: false, error: deviceError });
});

describe.each(signers)('signing device of $flow', ({ sign, signingCall }) => {
    it.each([
        {
            name: 'another wallet',
            device: {
                ...connectedDevice,
                state: { staticSessionId: '1stTestnetAddress@device_b:0' },
            } as const,
        },
        { name: 'a wallet that is not known yet', device: connectedDevice },
        {
            name: 'a wallet that is not known, since it is not acquired',
            device: { connected: true, available: false } as const,
        },
    ])('signs nothing when the connected device holds $name', async ({ device }) => {
        const store = createStore(mockSuiteDevice(device));

        const result = await sign(store);

        expect(signingCall).not.toHaveBeenCalled();
        expect(result.payload).toMatchObject({ error: 'device-mismatch' });
    });

    it.each([
        {
            name: 'connected with the wallet of the account',
            device: { ...connectedDevice, state: accountWalletState },
        },
        {
            name: 'view-only with the wallet of the account',
            device: { state: accountWalletState },
        },
        { name: 'view-only without a wallet state', device: {} },
    ])('asks the selected device when it is $name', async ({ device }) => {
        const store = createStore(mockSuiteDevice(device));

        const result = await sign(store);

        expect(signingCall).toHaveBeenCalledTimes(1);
        expect(result.payload).toEqual(deviceError);
    });
});
