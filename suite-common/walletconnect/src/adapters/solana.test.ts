import { type WalletKitTypes } from '@reown/walletkit';

import { type RequestPopupCall } from '@suite-common/connect-popup';
import { deviceInitialState } from '@suite-common/device';
import { Feature } from '@suite-common/message-system';
import { mockMessageSystemStateWithFeatureFlags } from '@suite-common/message-system/mocks';
import { mockSuiteDevice } from '@suite-common/suite-types/mocks';
import { initialWalletSettingsState } from '@suite-common/wallet-core';
import { asAccountDescriptor } from '@suite-common/wallet-types';
import { mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { TrezorBlockchain } from '@trezor/blockchain-core';
import { createMockDeps } from '@trezor/dependency-injection';
import { asNetworkSymbol } from '@trezor/network-module-types';
import { createMockDispatch } from '@trezor/redux-utils/mocks';

import { type SolanaRequestThunkDeps, type SolanaRequestThunkState, solanaAdapter } from './solana';
import { type WalletConnectSession } from '../walletConnectTypes';

const account = mockWalletAccount({
    symbol: asNetworkSymbol('sol'),
    descriptor: asAccountDescriptor('9WzDXwBbmkg8ZTbNMqUxvQRAyrZzDsGYdLVL9zYtAWWM'),
    path: "m/44'/501'/0'/0'",
    visible: true,
});

const session: WalletConnectSession = {
    topic: 'session-topic',
    namespaces: {},
    peer: { metadata: { name: 'dApp', url: 'https://dapp.example', icons: [] } },
    lastAccount: account,
};

const event: WalletKitTypes.SessionRequest = {
    id: 1,
    topic: session.topic,
    params: {
        request: {
            method: 'solana_signAndSendTransaction',
            params: { transaction: Buffer.from('unsigned-tx').toString('base64') },
        },
        chainId: 'solana:5eykt4UsFv8P8NJdTREpY1vzqKqZKvdp',
    },
    verifyContext: {
        verified: { origin: 'https://dapp.example', validation: 'VALID', verifyUrl: '' },
    },
};

const signAndSend = async (mevProtection: boolean, isMevProtectionFeatureEnabled: boolean) => {
    const state: SolanaRequestThunkState = {
        device: { ...deviceInitialState, selectedDevice: mockSuiteDevice() },
        messageSystem: mockMessageSystemStateWithFeatureFlags({
            [Feature.mevProtection]: isMevProtectionFeatureEnabled,
        }),
        wallet: {
            accounts: [account],
            settings: { ...initialWalletSettingsState, mevProtection },
        },
        walletConnect: { sessions: [session], pendingProposal: undefined },
    };
    const getState = () => state;
    // `mock` drops the generic of RequestPopupCall, so its result isn't assignable back to it.
    const requestPopupCall: jest.MockedFunction<RequestPopupCall> = jest.fn();
    requestPopupCall.mockResolvedValue({
        success: true,
        payload: { signature: 'ab', serializedTx: 'signed-tx' },
    });
    const extra = createMockDeps<SolanaRequestThunkDeps>({ services: { requestPopupCall } });
    const { dispatch } = createMockDispatch({ getState, extra });

    const result = await solanaAdapter.requestThunk({ event })(dispatch, getState, extra).unwrap();

    expect(result).toEqual({ signature: 'txid' });
};

describe('solanaAdapter solana_signAndSendTransaction', () => {
    beforeEach(() => {
        jest.spyOn(TrezorBlockchain, 'estimateFee').mockResolvedValue({
            success: true,
            payload: {
                blockTime: 1,
                minFee: 1,
                maxFee: 1,
                minPriorityFee: 0,
                levels: [{ feePerUnit: '5000', feePayer: account.descriptor }],
            },
        });
        jest.spyOn(TrezorBlockchain, 'pushTransaction').mockResolvedValue({
            success: true,
            payload: { txid: 'txid' },
        });
    });

    afterEach(() => {
        jest.restoreAllMocks();
    });

    it.each`
        mevProtection | isMevProtectionFeatureEnabled | disableAlternativeRPC
        ${true}       | ${true}                       | ${false}
        ${false}      | ${true}                       | ${true}
        ${true}       | ${false}                      | ${true}
        ${false}      | ${false}                      | ${true}
    `(
        'pushes with disableAlternativeRPC=$disableAlternativeRPC when the setting is $mevProtection and the feature is $isMevProtectionFeatureEnabled',
        async ({ mevProtection, isMevProtectionFeatureEnabled, disableAlternativeRPC }) => {
            await signAndSend(mevProtection, isMevProtectionFeatureEnabled);

            expect(TrezorBlockchain.pushTransaction).toHaveBeenCalledWith({
                coin: 'sol',
                tx: 'signed-tx',
                disableAlternativeRPC,
            });
        },
    );
});
