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
    let connected = true;
    const signer = mockSuiteDevice({ connected: true });
    const getState = () => ({
        device: {
            ...deviceInitialState,
            devices: connected ? [signer] : [],
            selectedDevice: connected ? signer : mockSuiteDevice({ connected: true }),
        },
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

    return {
        controller,
        request,
        disconnect: () => {
            connected = false;
        },
    };
};

it.each([
    ['late signature', activateStellarTokenThunk, 'signing-cancelled'],
    ['Connect cancellation', deactivateStellarTokenThunk, 'signing-cancelled'],
    ['disconnect', activateStellarTokenThunk, 'device-disconnected'],
] as const)(
    'leaving review cancels only the active signing call and prevents broadcast on %s',
    async (outcome, thunk, error) => {
        const started = createDeferred<void>();
        const signed =
            createDeferred<Awaited<ReturnType<typeof TrezorConnect.stellarSignTransaction>>>();
        const sign = jest.spyOn(TrezorConnect, 'stellarSignTransaction').mockImplementation(() => {
            started.resolve();

            return signed.promise;
        });
        const cancel = jest.spyOn(TrezorConnect, 'cancel').mockImplementation(() => undefined);
        const push = jest.spyOn(TrezorBlockchain, 'pushTransaction').mockRejectedValue(new Error());

        const { controller, request, disconnect } = startTokenChange(thunk);

        await Promise.race([started.promise, request]);
        if (outcome === 'disconnect') disconnect();
        controller.abort();
        signed.resolve(
            outcome === 'late signature'
                ? { success: true, payload: { publicKey: 'aa', signature: 'bb' } }
                : { success: false, error: { code: 'Method_Cancel', message: 'tx-cancelled' } },
        );
        const result = await request;

        expect(thunk.rejected.match(result)).toBe(true);
        expect(result.payload).toMatchObject({ error });
        const callId = sign.mock.calls[0]?.[0].callId;
        expect(isUUID(callId)).toBe(true);
        expect(cancel).toHaveBeenCalledTimes(1);
        expect(cancel).toHaveBeenCalledWith({ callId, reason: 'tx-cancelled' });
        expect(push).not.toHaveBeenCalled();
    },
);

it('finishes a broadcast that started before the user left review', async () => {
    jest.spyOn(TrezorConnect, 'stellarSignTransaction').mockResolvedValue({
        success: true,
        payload: { publicKey: 'aa', signature: 'bb' },
    });
    const cancel = jest.spyOn(TrezorConnect, 'cancel').mockImplementation(() => undefined);
    const started = createDeferred<void>();
    const broadcast =
        createDeferred<Awaited<ReturnType<typeof TrezorBlockchain.pushTransaction>>>();
    const push = jest.spyOn(TrezorBlockchain, 'pushTransaction').mockImplementation(() => {
        started.resolve();

        return broadcast.promise;
    });

    const { controller, request } = startTokenChange(deactivateStellarTokenThunk);
    await Promise.race([started.promise, request]);
    controller.abort();
    broadcast.resolve({ success: true, payload: { txid: 'submitted' } });
    const result = await request;

    expect(push).toHaveBeenCalledWith(expect.objectContaining({ tx: 'signed' }));
    expect(cancel).not.toHaveBeenCalled();
    expect(deactivateStellarTokenThunk.fulfilled.match(result)).toBe(true);
});

it.each(['Failure_ActionCancelled', 'Failure_PinCancelled', 'Method_Cancel'] as const)(
    'handles %s as a cancellation when the device declines signing',
    async code => {
        jest.spyOn(TrezorConnect, 'stellarSignTransaction').mockResolvedValue({
            success: false,
            error: { code, message: 'Cancelled' },
        });

        const { request } = startTokenChange(activateStellarTokenThunk);
        expect((await request).payload).toMatchObject({ error: 'signing-cancelled' });
    },
);

it('recognizes a transport disconnect even before the device state updates', async () => {
    jest.spyOn(TrezorConnect, 'stellarSignTransaction').mockResolvedValue({
        success: false,
        error: { message: 'device disconnected during action', code: 'Failure_UnknownCode' },
    });

    const { request } = startTokenChange(deactivateStellarTokenThunk);
    const result = await request;

    expect(result.payload).toMatchObject({ error: 'device-disconnected' });
});

it('does not ask the device to sign when the review was left before signing started', async () => {
    const sign = jest.spyOn(TrezorConnect, 'stellarSignTransaction').mockRejectedValue(new Error());

    const { controller, request } = startTokenChange(activateStellarTokenThunk);
    controller.abort();
    const result = await request;

    expect(activateStellarTokenThunk.rejected.match(result)).toBe(true);
    expect(result.payload).toEqual({ error: 'signing-cancelled', message: 'tx-cancelled' });
    expect(sign).not.toHaveBeenCalled();
});
