import { mockSuiteDevice } from '@suite-common/suite-types/mocks';
import { mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { TrezorBlockchain } from '@trezor/blockchain-core';
import TrezorConnect from '@trezor/connect';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { signTronContract } from './signTronContract';

const account = mockWalletAccount({ symbol: asNetworkSymbol('trx') });
const device = mockSuiteDevice();

beforeEach(() => {
    jest.clearAllMocks();
    jest.spyOn(TrezorBlockchain, 'getInfo').mockResolvedValue({
        success: true,
        payload: { blockHash: 'a'.repeat(64), blockHeight: 1 },
    } as never);
    jest.spyOn(TrezorConnect, 'tronComposeTransaction').mockResolvedValue({
        success: true,
        payload: { ref_block_bytes: '0001', ref_block_hash: 'abcd', expiration: 1, timestamp: 0 },
    } as never);
});

it.each([
    'FreezeBalanceV2Contract',
    'UnfreezeBalanceV2Contract',
    'WithdrawBalanceContract',
    'WithdrawExpireUnfreezeContract',
    'VoteWitnessContract',
] as const)('classifies device rejection for %s as cancelled', async type => {
    jest.spyOn(TrezorConnect, 'tronSignTransaction').mockResolvedValue({
        success: false,
        error: {
            code: 'Failure_ActionCancelled',
            message: 'private error with address and amount',
        },
    });
    const result = await signTronContract({
        account,
        device,
        contract: { type, parameter: { value: {} } } as never,
    });
    expect(result).toEqual({ error: { kind: 'cancelled' } });
});

it.each([
    { code: 'Failure_PinCancelled', message: 'cancelled', expected: true },
    { code: 'Method_Cancel', message: 'tx-cancelled', expected: true },
    { code: 'Method_Cancel', message: 'tx-timeout', expected: false },
    { code: 'Device_Disconnected', message: 'disconnected', expected: false },
])('classifies $code/$message', async ({ code, message, expected }) => {
    jest.spyOn(TrezorConnect, 'tronSignTransaction').mockResolvedValue({
        success: false,
        error: { code, message },
    } as never);
    const result = await signTronContract({
        account,
        device,
        contract: { type: 'VoteWitnessContract', parameter: { value: {} } } as never,
    });
    expect(result).toEqual({
        error: expected ? { kind: 'cancelled' } : { kind: 'sign-failed', message },
    });
});

it.each([
    ['TrezorBlockchain.getInfo', () => jest.spyOn(TrezorBlockchain, 'getInfo')],
    ['tronComposeTransaction', () => jest.spyOn(TrezorConnect, 'tronComposeTransaction')],
    ['tronSignTransaction', () => jest.spyOn(TrezorConnect, 'tronSignTransaction')],
] as const)(
    'returns a safe error if %s rejects while preparing the transaction',
    async (_, spyOnMethod) => {
        spyOnMethod().mockRejectedValueOnce(new Error('Backend account data'));

        await expect(
            signTronContract({
                account,
                device,
                contract: { type: 'UnfreezeBalanceV2Contract', parameter: { value: {} } } as never,
            }),
        ).resolves.toEqual({ error: { kind: 'sign-failed' } });
    },
);
