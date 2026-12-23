import { deviceInitialState } from '@suite-common/device';
import { mockSuiteDevice } from '@suite-common/suite-types/mocks';
import { mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { getConvertedOrDefaultFeeInfo } from '@suite-common/wallet-utils';
import { TrezorBlockchain } from '@trezor/blockchain-core';
import TrezorConnect from '@trezor/connect';
import { asNetworkSymbol } from '@trezor/network-module-types';
import { createMockDispatch } from '@trezor/redux-utils/mocks';
import { createDeferred, isUUID } from '@trezor/utils';

import { activateStellarTokenThunk, deactivateStellarTokenThunk } from './stellarTokenThunks';

jest.mock('@suite-common/wallet-utils', () => ({
    ...jest.requireActual('@suite-common/wallet-utils'),
    getStellarTrustlineMemo: () => Promise.resolve('USD Coin'),
}));

jest.mock('@trezor/network-stellar/runtime', () => {
    const buildTransaction = () => ({
        toXdr: () => 'unsigned',
        addSignature: () => undefined,
        toEnvelope: () => ({ toXdr: () => 'signed' }),
    });

    return {
        __esModule: true,
        default: () =>
            Promise.resolve({
                buildAddTrustlineTransaction: buildTransaction,
                buildRemoveTrustlineTransaction: buildTransaction,
            }),
    };
});

afterEach(() => {
    jest.restoreAllMocks();
});

const startTokenChange = (thunk: typeof activateStellarTokenThunk) => {
    const account = mockWalletAccount({ symbol: asNetworkSymbol('xlm') });
    const data = getConvertedOrDefaultFeeInfo({ networkType: 'stellar' });
    const getState = () => ({
        device: { ...deviceInitialState, selectedDevice: mockSuiteDevice() },
        wallet: { fees: { [account.symbol]: { status: 'loaded' as const, data } } },
    });
    const { dispatch } = createMockDispatch({ getState, extra: {} });
    const controller = new AbortController();
    const request = thunk({
        signingSignal: controller.signal,
        account,
        contractAddress: 'USDC-GA5ZSEJYB37JRC5AVCIA5MOP4RHTM335X2KGX3IHOJAPP5RE34K4KZVN',
        selectedFee: 'custom',
        customFeePerUnit: '100',
    })(dispatch, getState, {});

    return { controller, request };
};

it.each([
    ['activation', activateStellarTokenThunk],
    ['deactivation', deactivateStellarTokenThunk],
] as const)(
    '%s cancels only its signing request and never broadcasts a late signature',
    async (_, thunk) => {
        const started = createDeferred<void>();
        const signed =
            createDeferred<Awaited<ReturnType<typeof TrezorConnect.stellarSignTransaction>>>();
        const sign = jest.spyOn(TrezorConnect, 'stellarSignTransaction').mockImplementation(() => {
            started.resolve();

            return signed.promise;
        });
        const cancel = jest.spyOn(TrezorConnect, 'cancel').mockImplementation(() => undefined);
        const push = jest.spyOn(TrezorBlockchain, 'pushTransaction').mockRejectedValue(new Error());

        const { controller, request } = startTokenChange(thunk);

        await Promise.race([started.promise, request]);
        controller.abort();
        signed.resolve({ success: true, payload: { publicKey: 'aa', signature: 'bb' } });
        const result = await request;

        expect(thunk.rejected.match(result)).toBe(true);
        const callId = sign.mock.calls[0]?.[0].callId;
        expect(isUUID(callId)).toBe(true);
        expect(cancel).toHaveBeenCalledTimes(1);
        expect(cancel).toHaveBeenCalledWith({ callId, reason: 'tx-cancelled' });
        expect(push).not.toHaveBeenCalled();
    },
);

it('does not ask the device to sign when the review was left before signing started', async () => {
    const sign = jest.spyOn(TrezorConnect, 'stellarSignTransaction').mockRejectedValue(new Error());

    const { controller, request } = startTokenChange(activateStellarTokenThunk);
    controller.abort();
    const result = await request;

    expect(activateStellarTokenThunk.rejected.match(result)).toBe(true);
    expect(result.payload).toEqual({ error: 'signing-cancelled', message: 'tx-cancelled' });
    expect(sign).not.toHaveBeenCalled();
});
