import { createTestCompositionRoot } from '@suite-common/test-utils';
import { getNetwork } from '@suite-common/wallet-config';
import { type FeeInfo, type FormState } from '@suite-common/wallet-types';
import { mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { getDefaultValues } from '@suite-common/wallet-utils';
import TrezorConnect, { type AccountUtxo } from '@trezor/connect';
import { asNetworkSymbol } from '@trezor/network-module-types';

import {
    type ComposeSendFormTransactionFeeLevelsThunkState,
    composeSendFormTransactionFeeLevelsThunk,
} from './sendFormThunks';
import { initialWalletSettingsState } from '../settings/walletSettingsReducer';

const EXPOSED_ADDRESS = 'bc1qexposed';
const PROTECTED_ADDRESS = 'bc1qprotected';

const mockUtxo = (address: string, txidChar: string): AccountUtxo => ({
    txid: txidChar.repeat(64),
    vout: 0,
    amount: '10000',
    address,
    path: "m/84'/0'/0'/0/0",
    blockHeight: 800000,
    confirmations: 10,
});

const exposedUtxo = mockUtxo(EXPOSED_ADDRESS, 'a');
const protectedUtxo = mockUtxo(PROTECTED_ADDRESS, 'b');

const account = mockWalletAccount({
    symbol: asNetworkSymbol('btc'),
    path: "m/84'/0'/0'",
    utxo: [exposedUtxo, protectedUtxo],
    addresses: {
        used: [],
        unused: [],
        change: [
            {
                address: 'bc1qchange',
                path: "m/84'/0'/0'/1/0",
                transfers: 0,
                balance: '0',
                sent: '0',
                received: '0',
            },
        ],
    },
});

const feeInfo: FeeInfo = {
    blockHeight: 1,
    blockTime: 10,
    minFee: 1,
    maxFee: 100,
    minPriorityFee: 0,
    dustLimit: 546,
    levels: [{ label: 'normal', feePerUnit: '2', blocks: 2 }],
};

const getFormState = (isCoinControlEnabled: boolean): FormState => {
    const defaults = getDefaultValues({ value: 'usd', label: 'usd' }, 'bitcoin');

    return {
        ...defaults,
        outputs: [{ ...defaults.outputs[0]!, address: 'bc1qrecipient', amount: '0.00005' }],
        isCoinControlEnabled,
        selectedUtxos: isCoinControlEnabled ? [exposedUtxo] : [],
    };
};

type ComposeWithParams = {
    exposedAddressAmounts?: Record<string, string>;
    isCoinControlEnabled?: boolean;
};

const composeWith = async ({
    exposedAddressAmounts,
    isCoinControlEnabled = false,
}: ComposeWithParams) => {
    const composeTransaction = jest
        .spyOn(TrezorConnect, 'composeTransaction')
        .mockClear()
        // Only the request matters here; an empty answer keeps the rest of the thunk quiet.
        .mockResolvedValue({ success: true, payload: [] });
    // The bitcoin branch reads nothing but wallet settings.
    const preloadedState = {
        wallet: { settings: initialWalletSettingsState },
    } as ComposeSendFormTransactionFeeLevelsThunkState;
    const { store } = createTestCompositionRoot<
        void,
        ComposeSendFormTransactionFeeLevelsThunkState
    >({
        preloadedState,
    }).services;

    await store.dispatch(
        composeSendFormTransactionFeeLevelsThunk({
            formState: getFormState(isCoinControlEnabled),
            composeContext: {
                account,
                network: getNetwork('btc'),
                feeInfo,
                exposedAddressAmounts,
            },
        }),
    );

    const [params] = composeTransaction.mock.calls[0] ?? [];

    return params;
};

describe(composeSendFormTransactionFeeLevelsThunk.name, () => {
    it('hands the exposed amounts to the composer and asks it to consolidate', async () => {
        const params = await composeWith({
            exposedAddressAmounts: { [EXPOSED_ADDRESS]: '10000' },
        });

        expect(params?.utxo).toEqual([
            { ...exposedUtxo, exposedAddressAmount: '10000' },
            { ...protectedUtxo, exposedAddressAmount: undefined },
        ]);
        expect(params?.consolidateSpentAddresses).toBe(true);
    });

    it('leaves an explicit coin control choice alone', async () => {
        const params = await composeWith({
            exposedAddressAmounts: { [EXPOSED_ADDRESS]: '10000' },
            isCoinControlEnabled: true,
        });

        expect(params?.consolidateSpentAddresses).toBe(false);
    });

    it('composes exactly as before while the feature is off', async () => {
        const params = await composeWith({});

        expect(params?.utxo).toEqual([exposedUtxo, protectedUtxo]);
        expect(params?.consolidateSpentAddresses).toBe(false);
    });
});
