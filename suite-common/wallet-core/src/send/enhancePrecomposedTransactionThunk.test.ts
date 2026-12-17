import { mockSuiteDevice } from '@suite-common/suite-types/mocks';
import { createTestCompositionRoot } from '@suite-common/test-utils';
import { type Account, type FormState } from '@suite-common/wallet-types';
import { type DefinitionsChannel } from '@trezor/connect-common';
import { asGetter } from '@trezor/dependency-injection';

import { sendFormActions } from './sendFormActions';
import {
    type EnhancePrecomposedTransactionThunkDeps,
    type EnhancePrecomposedTransactionThunkState,
    enhancePrecomposedTransactionThunk,
} from './sendFormThunks';

const TOKEN_CONTRACT = '0xA0b86991c6218b36c1d19d4a2e9eb0ce3606eb48';
const TOKEN_FILE = 'chain-id/1/token-a0b86991c6218b36c1d19d4a2e9eb0ce3606eb48.dat';

const account = {
    symbol: 'eth',
    networkType: 'ethereum',
    key: 'eth-account',
} as unknown as Account;
const formState = { outputs: [] } as unknown as FormState;
const precomposedTransaction = {
    type: 'final',
    token: { contract: TOKEN_CONTRACT },
    outputs: [],
} as any;

const enhance = (
    definitionsChannel: DefinitionsChannel | undefined,
    firmwareVersion: [number, number, number],
) => {
    const [major_version, minor_version, patch_version] = firmwareVersion;
    const { store } = createTestCompositionRoot<
        EnhancePrecomposedTransactionThunkDeps,
        EnhancePrecomposedTransactionThunkState
    >({
        preloadedState: {
            device: {
                selectedDevice: mockSuiteDevice(undefined, {
                    major_version,
                    minor_version,
                    patch_version,
                }),
            },
        } as EnhancePrecomposedTransactionThunkState,
        services: () => ({ getDebugSettings: asGetter(() => ({ definitionsChannel })) }),
    }).services;

    return store
        .dispatch(
            enhancePrecomposedTransactionThunk({
                transactionFormValues: formState,
                precomposedTransaction,
                selectedAccount: account,
            }),
        )
        .unwrap();
};

describe('enhancePrecomposedTransactionThunk', () => {
    let fetchMock: jest.SpyInstance;

    beforeEach(() => {
        fetchMock = jest.spyOn(global, 'fetch').mockResolvedValue({ ok: true } as Response);
    });

    afterEach(() => jest.restoreAllMocks());

    it.each<[DefinitionsChannel | undefined, [number, number, number], string]>([
        [undefined, [2, 12, 0], `https://data.trezor.io/firmware/definitions/eth/${TOKEN_FILE}`],
        [
            'production',
            [2, 13, 0],
            `https://data.trezor.io/firmware/definitions/v2/eth/${TOKEN_FILE}`,
        ],
        [
            'development',
            [2, 13, 0],
            `https://dev.firmware.sldev.cz/unsigned/v2/definitions/eth/${TOKEN_FILE}`,
        ],
        [
            'development',
            [1, 14, 1],
            `https://dev.firmware.sldev.cz/unsigned/v1/definitions/eth/${TOKEN_FILE}`,
        ],
        [
            'signed',
            [2, 13, 0],
            `https://dev.firmware.sldev.cz/signed/v2/definitions/eth/${TOKEN_FILE}`,
        ],
    ])(
        'checks the token definition on the %s channel for firmware %j',
        async (channel, firmwareVersion, url) => {
            await enhance(channel, firmwareVersion);

            expect(fetchMock).toHaveBeenCalledWith(url, { method: 'HEAD' });
        },
    );

    describe('Solana review deadline', () => {
        const solanaAccount = {
            symbol: 'sol',
            networkType: 'solana',
            key: 'sol-account',
        } as unknown as Account;

        const getStoredCreatedTimestamp = async (
            unavailableCapabilities: Record<string, 'update-required'>,
        ) => {
            const { store } = createTestCompositionRoot<
                EnhancePrecomposedTransactionThunkDeps,
                EnhancePrecomposedTransactionThunkState
            >({
                preloadedState: {
                    device: {
                        selectedDevice: { ...mockSuiteDevice(), unavailableCapabilities },
                    },
                } as EnhancePrecomposedTransactionThunkState,
                services: () => ({ getDebugSettings: asGetter(() => ({})) }),
            }).services;

            await store
                .dispatch(
                    enhancePrecomposedTransactionThunk({
                        transactionFormValues: formState,
                        precomposedTransaction: { type: 'final', outputs: [] } as any,
                        selectedAccount: solanaAccount,
                    }),
                )
                .unwrap();

            const storeAction = store
                .getActions()
                .find(sendFormActions.storePrecomposedTransaction.match);

            return storeAction?.payload.precomposedTransaction.createdTimestamp;
        };

        it('has no deadline when the device replaces the blockhash after the review', async () => {
            expect(await getStoredCreatedTimestamp({})).toBeUndefined();
        });

        it('counts down when the firmware cannot replace the blockhash', async () => {
            expect(
                await getStoredCreatedTimestamp({ solanaReplaceBlockhash: 'update-required' }),
            ).toEqual(expect.any(Number));
        });
    });

    it('rejects with a typed send form error when no device is selected', async () => {
        const { store } = createTestCompositionRoot<
            EnhancePrecomposedTransactionThunkDeps,
            EnhancePrecomposedTransactionThunkState
        >({
            preloadedState: {
                device: { selectedDevice: undefined },
            } as EnhancePrecomposedTransactionThunkState,
            services: () => ({ getDebugSettings: asGetter(() => ({})) }),
        }).services;

        await expect(
            store
                .dispatch(
                    enhancePrecomposedTransactionThunk({
                        transactionFormValues: formState,
                        precomposedTransaction,
                        selectedAccount: account,
                    }),
                )
                .unwrap(),
        ).rejects.toEqual({ error: 'enhance-transaction-failed', message: 'Device not found' });
    });
});
