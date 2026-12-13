import { combineReducers } from '@reduxjs/toolkit';

import { type DeviceRootState, deviceInitialState } from '@suite-common/device';
import { mockSuiteDevice } from '@suite-common/suite-types/mocks';
import { createTestCompositionRoot } from '@suite-common/test-utils';
import { getNetwork } from '@suite-common/wallet-config';
import {
    type TransactionsRootState,
    type WalletSettingsRootState,
    initialWalletSettingsState,
    transactionsInitialState,
} from '@suite-common/wallet-core';
import type {
    AccountWithNetworkType,
    ComposeActionContext,
    StakeFormState,
    StakeType,
    WalletSettings,
} from '@suite-common/wallet-types';
import {
    type EthereumStakingGoldenOperation,
    MOCK_ETHEREUM_STAKING_GOLDEN_AMOUNTS,
    MOCK_ETHEREUM_STAKING_GOLDEN_DEVICE,
    MOCK_ETHEREUM_STAKING_GOLDEN_FEE_INFO,
    MOCK_ETHEREUM_STAKING_GOLDEN_RESPONSES,
    MOCK_ETHEREUM_STAKING_GOLDEN_SCENARIOS,
    MOCK_ETHEREUM_STAKING_GOLDEN_SETTINGS,
    createEthereumStakingGoldenRecorder,
    mockEthereumStakingAccount,
    mockEthereumStakingGoldenPayloads,
} from '@suite-common/wallet-types/mocks';
import { TrezorBlockchain } from '@trezor/blockchain-core';
import TrezorConnect from '@trezor/connect';
import {
    fromWei,
    getEthereumStakingAddressByType,
    getStakeFormsDefaultValues,
} from '@trezor/network-ethereum-suite-common';
import {
    type PrecomposedLevels,
    isFinalPrecomposedTransaction,
} from '@trezor/network-module-suite-common-types';

import { composeTransaction, signTransactionThunk } from './stakeFormEthereumActions';

// The desktop write path of the Ethereum pooled product, recorded as the oracle of the EVM kit:
// what the compose action asks the backend and what the sign thunk asks the backend and the
// device, on the Ethereum staking scenario accounts. Connect and the blockchain are the shared manual mocks of
// the test utils, scripted here through the recorder. Removed with the legacy actions; the
// recordings stay in the fixture.
type State = DeviceRootState & TransactionsRootState & WalletSettingsRootState;

type EthereumAccount = AccountWithNetworkType<'ethereum'>;

const STAKE_TYPE_BY_OPERATION: Record<EthereumStakingGoldenOperation, StakeType> = {
    stake: 'stake',
    unstake: 'unstake',
    withdraw: 'claim',
};

const OPERATIONS: EthereumStakingGoldenOperation[] = ['stake', 'unstake', 'withdraw'];

const recorder = createEthereumStakingGoldenRecorder();

const scriptBackend = (account: EthereumAccount) => {
    (TrezorBlockchain.estimateFee as jest.Mock).mockImplementation(
        recorder.record('estimateFee', {
            success: true,
            payload: {
                levels: [{ feeLimit: MOCK_ETHEREUM_STAKING_GOLDEN_RESPONSES.estimatedGasLimit }],
            },
        }),
    );
    (TrezorBlockchain.getAccountInfo as jest.Mock).mockImplementation(
        recorder.record('getAccountInfo', {
            success: true,
            payload: {
                descriptor: account.descriptor,
                balance: account.balance,
                availableBalance: account.availableBalance,
                empty: false,
                misc: {
                    nonce: MOCK_ETHEREUM_STAKING_GOLDEN_RESPONSES.confirmedNonce,
                    confirmedNonce: MOCK_ETHEREUM_STAKING_GOLDEN_RESPONSES.confirmedNonce,
                    stakingPools: account.misc?.stakingPools,
                },
            },
        }),
    );
    (TrezorConnect.ethereumSignTransaction as jest.Mock).mockImplementation(
        recorder.record('ethereumSignTransaction', {
            success: true,
            payload: { serializedTx: MOCK_ETHEREUM_STAKING_GOLDEN_RESPONSES.serializedTx },
        }),
    );
};

const buildStore = (account: EthereumAccount) =>
    createTestCompositionRoot<void, State>({
        reducer: combineReducers({
            device: (): State['device'] => ({
                ...deviceInitialState,
                selectedDevice: mockSuiteDevice(MOCK_ETHEREUM_STAKING_GOLDEN_DEVICE),
            }),
            wallet: combineReducers({
                accounts: (): State['wallet']['accounts'] => [account],
                transactions: () => transactionsInitialState,
                settings: (): WalletSettings => ({
                    ...initialWalletSettingsState,
                    ...MOCK_ETHEREUM_STAKING_GOLDEN_SETTINGS,
                }),
            }),
        }),
    }).services.store;

const buildFormValues = (account: EthereumAccount, operation: EthereumStakingGoldenOperation) => {
    const stakeType = STAKE_TYPE_BY_OPERATION[operation];

    // The forms hold the amount in ether; the claim form fills in the claimable amount. The
    // legacy defaults type their options loosely, so the form values are cast as the forms do.
    return {
        ...getStakeFormsDefaultValues({
            address: getEthereumStakingAddressByType(account.symbol, stakeType),
            stakeType,
            amount: fromWei(MOCK_ETHEREUM_STAKING_GOLDEN_AMOUNTS[operation]).toEther(),
        }),
        selectedFee: 'normal',
    } as StakeFormState;
};

const runLegacyDesktopFlow = async (operation: EthereumStakingGoldenOperation) => {
    const account = mockEthereumStakingAccount(MOCK_ETHEREUM_STAKING_GOLDEN_SCENARIOS[operation]);
    const formValues = buildFormValues(account, operation);
    const formState: ComposeActionContext = {
        account,
        network: getNetwork(account.symbol),
        feeInfo: MOCK_ETHEREUM_STAKING_GOLDEN_FEE_INFO,
    };

    scriptBackend(account);

    const levels = (await composeTransaction(formValues, formState)()) as
        PrecomposedLevels | undefined;
    const compose = recorder.take();
    const transactionInfo = levels?.normal;

    if (!isFinalPrecomposedTransaction(transactionInfo)) {
        throw new Error(`The legacy ${operation} compose returned no final normal level.`);
    }

    const serializedTx = await buildStore(account).dispatch(
        signTransactionThunk({ account, formValues, transactionInfo }),
    );
    const sign = recorder.take();

    return { serializedTx, compose, sign };
};

describe('legacy desktop ethereum staking payloads', () => {
    beforeEach(() => {
        jest.spyOn(console, 'error').mockImplementation(() => {});
    });

    afterEach(() => {
        jest.restoreAllMocks();
    });

    it.each(OPERATIONS)('composes and signs a %s as recorded', async operation => {
        const { serializedTx, compose, sign } = await runLegacyDesktopFlow(operation);

        expect(serializedTx).toBe(MOCK_ETHEREUM_STAKING_GOLDEN_RESPONSES.serializedTx);
        expect(compose).toEqual(mockEthereumStakingGoldenPayloads.desktop[operation].compose);
        expect(sign).toEqual(mockEthereumStakingGoldenPayloads.desktop[operation].sign);
    });
});
