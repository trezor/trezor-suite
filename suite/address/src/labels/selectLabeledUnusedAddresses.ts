import { type SelectedAccountRootState } from '@suite/account';
import {
    type LegacyLabelingVisibleRootState,
    selectIsLegacyLabelingVisible,
    selectLabelingDataForSelectedAccount,
} from '@suite/metadata';
import { type MessageSystemRootState } from '@suite-common/message-system';
import {
    type SuiteSyncDataRootState,
    type WithSuiteSyncAndDeviceState,
    selectIsSuiteSyncEnabled,
    selectSuiteSyncAddressLabels,
    selectSuiteSyncIssuedContactAddresses,
} from '@suite-common/suite-sync';
import { type Account, type ReceiveInfo } from '@suite-common/wallet-types';
import { parseStaticSessionId } from '@trezor/device-utils';
import { createWeakMapSelector } from '@trezor/redux-utils';

type SelectLabeledUnusedAddressesParams = {
    account: Pick<Account, 'addresses' | 'path' | 'descriptor' | 'deviceState' | 'symbol'>;
};

export type SelectLabeledUnusedAddressesState = LegacyLabelingVisibleRootState &
    SelectedAccountRootState &
    WithSuiteSyncAndDeviceState &
    MessageSystemRootState &
    SuiteSyncDataRootState;

const createMemoizedSelector = createWeakMapSelector.withTypes<SelectLabeledUnusedAddressesState>();

/**
 * Unused addresses Suite keeps from being offered again: labeled ones and ones issued to a
 * contact.
 */
export const selectLabeledUnusedAddresses = createMemoizedSelector(
    [
        selectIsLegacyLabelingVisible,
        selectLabelingDataForSelectedAccount,
        selectIsSuiteSyncEnabled,
        (
            state: SelectLabeledUnusedAddressesState,
            account: SelectLabeledUnusedAddressesParams['account'],
        ) => selectSuiteSyncAddressLabels(state, account.deviceState),
        (
            state: SelectLabeledUnusedAddressesState,
            account: SelectLabeledUnusedAddressesParams['account'],
        ) =>
            selectSuiteSyncIssuedContactAddresses(
                state,
                parseStaticSessionId(account.deviceState).walletDescriptor,
            ),
        (
            _state: SelectLabeledUnusedAddressesState,
            account: SelectLabeledUnusedAddressesParams['account'],
        ) => account.symbol,
        (
            _state: SelectLabeledUnusedAddressesState,
            account: SelectLabeledUnusedAddressesParams['account'],
        ) =>
            account.addresses
                ? account.addresses.unused
                : [{ path: account.path, address: account.descriptor }],
    ],
    (
        isLegacyLabelingVisible,
        { addressLabels },
        isSuiteSyncEnabled,
        suiteSyncAddressLabels,
        issuedContactAddresses,
        networkSymbol,
        accountUnusedAddresses,
    ): ReceiveInfo[] => {
        // Issued rows count even with Suite Sync labeling off: the address went to a contact.
        const issuedAddresses = new Set(
            issuedContactAddresses
                .filter(row => row.networkSymbol === networkSymbol)
                .map(row => row.address),
        );

        return accountUnusedAddresses.reduce<ReceiveInfo[]>((result, candidate) => {
            const suiteSyncLabel = isSuiteSyncEnabled
                ? suiteSyncAddressLabels.find(
                      suiteSyncAddress => suiteSyncAddress.address === candidate.address,
                  )?.label
                : undefined;

            const legacyLabel = isLegacyLabelingVisible
                ? addressLabels[candidate.address]
                : undefined;

            return suiteSyncLabel || legacyLabel || issuedAddresses.has(candidate.address)
                ? result.concat({
                      path: candidate.path,
                      address: candidate.address,
                  })
                : result;
        }, []);
    },
);
