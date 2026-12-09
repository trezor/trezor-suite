import type { SuiteSyncAddress, SuiteSyncOutput } from '@suite-common/suite-sync-storage';
import type { WalletDescriptor } from '@trezor/device-utils';
import type { AccountDescriptor } from '@trezor/network-module-suite-common-types';
import type { NetworkSymbol } from '@trezor/network-module-types';
import { createWeakMapSelector } from '@trezor/redux-utils';

import { selectSuiteSyncAccountLabel } from '../account/selectSuiteSyncAccountLabel';
import { selectSuiteSyncAccountAddressesByAccount } from '../address/suiteSyncAddressSelectors';
import { selectSuiteSyncOutputLabelsByAccount } from '../output/suiteSyncOutputSelectors';
import { type SuiteSyncDataRootState } from '../suiteSyncDataReducer';

export type SelectAllLabelsForAccountParams = {
    walletDescriptor: WalletDescriptor;
    accountDescriptor: AccountDescriptor;
    networkSymbol: NetworkSymbol;
};

export type AllLabelsForAccount = {
    accountLabel: string | null;
    addressLabels: SuiteSyncAddress[];
    outputLabels: SuiteSyncOutput[];
};

const createMemoizedSelector = createWeakMapSelector.withTypes<SuiteSyncDataRootState>();

export const selectAllLabelsForAccount = createMemoizedSelector(
    [
        (
            state,
            { walletDescriptor, accountDescriptor, networkSymbol }: SelectAllLabelsForAccountParams,
        ) => selectSuiteSyncAccountLabel(state, walletDescriptor, accountDescriptor, networkSymbol),
        (
            state,
            { walletDescriptor, accountDescriptor, networkSymbol }: SelectAllLabelsForAccountParams,
        ) =>
            selectSuiteSyncAccountAddressesByAccount(
                state,
                walletDescriptor,
                accountDescriptor,
                networkSymbol,
            ),
        (
            state,
            { walletDescriptor, accountDescriptor, networkSymbol }: SelectAllLabelsForAccountParams,
        ) =>
            selectSuiteSyncOutputLabelsByAccount(
                state,
                walletDescriptor,
                accountDescriptor,
                networkSymbol,
            ),
    ],
    (accountLabel, addressLabels, outputLabels): AllLabelsForAccount => ({
        accountLabel,
        addressLabels,
        outputLabels,
    }),
);
