import { combineReducers } from '@reduxjs/toolkit';

import {
    decrypt,
    metadataLabelingConstants,
    metadataReducer,
    providerInstance,
    selectLabelingDataForAccount,
} from '@suite/metadata';
import { prepareSuiteSettingsReducer } from '@suite/settings';
import { suiteLifecycleReducer } from '@suite/suite-lifecycle';
import { prepareDeviceReducer } from '@suite-common/device';
import { messageSystemInitialState } from '@suite-common/message-system';
import { mockMigrateSuiteSyncLabelsForRbfTransaction } from '@suite-common/suite-rbf-labels-migrations-types/mocks';
import { suiteSyncReducer } from '@suite-common/suite-sync';
import { mockSuiteDevice } from '@suite-common/suite-types/mocks';
import { createTestCompositionRoot, initPreloadedState } from '@suite-common/test-utils';
import { prepareAccountsReducer } from '@suite-common/wallet-core';
import { mockActionType, mockReducer } from '@trezor/redux-utils/mocks';

import {
    accountReceivingCoins,
    accountSpendingCoins,
    moveLabelsForRbfAccountsFixture,
} from './__fixtures__/moveLabelsForRbfAccounts.fixture';
import { moveLabelsForRbfMetadataStateFixture } from './__fixtures__/moveLabelsForRbfMetadataState.fixture';
import {
    moveLabelsForRbfTransactionsFixture,
    originalTransactionSpendAccount,
    transactionSendingCoinsReplacement,
} from './__fixtures__/moveLabelsForRbfTransactions.fixture';
import {
    type MoveLabelsForRbfThunkDeps,
    type MoveLabelsForRbfThunkState,
    asStateBeforePush,
    moveLabelsForRbfThunk,
} from './moveLabelsForRbfThunk';
import { mockExtraDependenciesForReducers } from '../../../mocks/mockExtraDependenciesForReducers';

const accountsReducer = prepareAccountsReducer(mockExtraDependenciesForReducers);
const deviceStaticSessionId = accountSpendingCoins.deviceState;
const device = mockSuiteDevice({
    state: { staticSessionId: deviceStaticSessionId },
    connected: true,
    metadata: {
        [metadataLabelingConstants.ENCRYPTION_VERSION]: {
            fileName: 'wallet.mtdt',
            key: '01'.repeat(32),
            aesKey: '02'.repeat(32),
        },
    },
});

const rootReducer = combineReducers({
    wallet: combineReducers({
        accounts: accountsReducer,
    }),
    metadata: metadataReducer,
    suiteLifecycle: suiteLifecycleReducer,
    suiteSettings: prepareSuiteSettingsReducer({
        actionTypes: { storageLoad: mockActionType('storageLoad') },
        reducers: { storageLoadSuiteSettings: mockReducer() },
    }),
    suiteSync: suiteSyncReducer,
    device: prepareDeviceReducer(mockExtraDependenciesForReducers),
    messageSystem: (state = messageSystemInitialState) => state,
});

type InitStoreParams = {
    wallet: MoveLabelsForRbfThunkState['wallet'];
    metadata: MoveLabelsForRbfThunkState['metadata'];
};

const initStore = ({ wallet, metadata }: InitStoreParams) =>
    createTestCompositionRoot<MoveLabelsForRbfThunkDeps, MoveLabelsForRbfThunkState>({
        reducer: rootReducer,
        preloadedState: initPreloadedState({
            rootReducer,
            partialState: {
                device: { devices: [device], selectedDevice: device },
                wallet,
                metadata,
            },
        }),
        services: () => ({
            migrateSuiteSyncLabelsForRbfTransaction: mockMigrateSuiteSyncLabelsForRbfTransaction(),
        }),
    }).services.store;

describe(moveLabelsForRbfThunk.name, () => {
    afterEach(() => {
        providerInstance.labels = undefined;
    });

    it('moves the labels onto new RBF transaction and deletes the label of the chained transaction', async () => {
        const store = initStore({
            wallet: {
                accounts: moveLabelsForRbfAccountsFixture,
            },
            metadata: moveLabelsForRbfMetadataStateFixture,
        });
        const stateBeforePush = asStateBeforePush({
            wallet: {
                accounts: moveLabelsForRbfAccountsFixture,
                transactions: {
                    fetchStatusDetail: {},
                    transactions: moveLabelsForRbfTransactionsFixture,
                    phishing: {},
                },
            },
        });

        await store.dispatch(
            moveLabelsForRbfThunk({
                newTxId: transactionSendingCoinsReplacement.txid,
                prevTxId: originalTransactionSpendAccount.txid,
                deviceStaticSessionId,
                stateBeforePush,
            }),
        );

        const accountSpendingCoinsMetadata = selectLabelingDataForAccount(
            store.getState(),
            accountSpendingCoins.key,
        );

        expect(accountSpendingCoinsMetadata.outputLabels).toStrictEqual({
            [transactionSendingCoinsReplacement.txid]: {
                '1': '1A',
                '2': '1B',
            },
        });

        const accountReceivingCoinsMetadata = selectLabelingDataForAccount(
            store.getState(),
            accountReceivingCoins.key,
        );

        expect(accountReceivingCoinsMetadata.outputLabels).toStrictEqual({
            [transactionSendingCoinsReplacement.txid]: {
                '1': '2A',
                '2': '2B',
            },
        });

        for (const account of moveLabelsForRbfAccountsFixture) {
            const keys = account.metadata[metadataLabelingConstants.ENCRYPTION_VERSION];
            if (!keys) throw new Error('Missing account metadata keys');

            const file = await providerInstance.labels?.getFileContent(keys.fileName);
            if (!file?.success || !file.payload) throw new Error('Missing saved labels');

            expect(decrypt(file.payload, keys.aesKey).outputLabels).toStrictEqual(
                selectLabelingDataForAccount(store.getState(), account.key).outputLabels,
            );
        }
    });
});
