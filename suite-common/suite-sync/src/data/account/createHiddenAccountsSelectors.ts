import { selectDeviceByStaticSessionId, selectDeviceStaticSessionId } from '@suite-common/device';
import { type MessageSystemRootState } from '@suite-common/message-system';
import { type Account } from '@suite-common/wallet-types';
import { type StaticSessionId } from '@trezor/connect';
import { createWeakMapSelector } from '@trezor/redux-utils';

import {
    NO_HIDDEN_ACCOUNT_IDS,
    filterOutHiddenAccounts,
    filterOutHiddenAccountsIfAnyShown,
    getIsAccountHidden,
    selectSuiteSyncHiddenAccountIds,
} from './hiddenAccountSelectors';
import {
    type WithSuiteSyncAndDeviceState,
    selectSuiteSyncInteraction,
} from '../../suiteSyncSelectors';
import { getIsSuiteSyncLabelingActionEnabled } from '../../suiteSyncUtils';
import { type SuiteSyncDataRootState } from '../suiteSyncDataReducer';

type HiddenAccountsBaseRootState = SuiteSyncDataRootState &
    WithSuiteSyncAndDeviceState &
    MessageSystemRootState;

/**
 * Selectors over the accounts the user hid. Each application decides when hiding is on (its own
 * experimental flag); while it is off, nothing is hidden, so every account shows again.
 */
export const createHiddenAccountsSelectors = <TState extends HiddenAccountsBaseRootState>(
    selectIsAccountHidingEnabled: (state: TState) => boolean,
) => {
    const createMemoizedSelector = createWeakMapSelector.withTypes<TState>();

    const selectHiddenAccountIds = (
        state: TState,
        deviceStaticSessionId: StaticSessionId | null,
    ) =>
        selectIsAccountHidingEnabled(state)
            ? selectSuiteSyncHiddenAccountIds(state, deviceStaticSessionId)
            : NO_HIDDEN_ACCOUNT_IDS;

    const selectSelectedDeviceHiddenAccountIds = (state: TState) =>
        selectHiddenAccountIds(state, selectDeviceStaticSessionId(state));

    const selectIsAccountHidden = (
        state: TState,
        account: Pick<Account, 'descriptor' | 'symbol' | 'deviceState'>,
    ) => getIsAccountHidden(account, selectHiddenAccountIds(state, account.deviceState));

    /**
     * Whether the account can be hidden or shown: its wallet must be able to write to Suite Sync,
     * the same rule its labels follow. A device without Suite Sync would fail the write silently.
     */
    const selectCanChangeAccountVisibility = (
        state: TState,
        deviceStaticSessionId: StaticSessionId,
    ) => {
        if (!selectIsAccountHidingEnabled(state)) return false;

        const suiteSyncInteraction = selectSuiteSyncInteraction(state, deviceStaticSessionId);
        const device = selectDeviceByStaticSessionId(state, deviceStaticSessionId);

        // Getting the keys needs the device.
        if (suiteSyncInteraction === 'keys-needed' && device?.connected === false) return false;

        return getIsSuiteSyncLabelingActionEnabled(suiteSyncInteraction);
    };

    /** Leaves out every hidden account, for lists that show the hidden ones apart. */
    const selectAccountsWithoutHidden = createMemoizedSelector(
        [
            (_state: TState, accounts: readonly Account[]) => accounts,
            (
                state: TState,
                _accounts: readonly Account[],
                deviceStaticSessionId: StaticSessionId | null,
            ) => selectHiddenAccountIds(state, deviceStaticSessionId),
        ],
        (accounts, hiddenAccountIds): readonly Account[] =>
            filterOutHiddenAccounts(accounts, hiddenAccountIds),
    );

    /** Leaves out hidden accounts but those of a network with no other account, for pickers. */
    const selectPickableAccounts = createMemoizedSelector(
        [
            (_state: TState, accounts: readonly Account[]) => accounts,
            (
                state: TState,
                _accounts: readonly Account[],
                deviceStaticSessionId: StaticSessionId | null,
            ) => selectHiddenAccountIds(state, deviceStaticSessionId),
        ],
        (accounts, hiddenAccountIds): readonly Account[] =>
            filterOutHiddenAccountsIfAnyShown(accounts, hiddenAccountIds),
    );

    /** `selectPickableAccounts` for the accounts of the selected device. */
    const selectSelectedDevicePickableAccounts = (state: TState, accounts: readonly Account[]) =>
        selectPickableAccounts(state, accounts, selectDeviceStaticSessionId(state));

    return {
        selectHiddenAccountIds,
        selectSelectedDeviceHiddenAccountIds,
        selectIsAccountHidden,
        selectCanChangeAccountVisibility,
        selectAccountsWithoutHidden,
        selectPickableAccounts,
        selectSelectedDevicePickableAccounts,
    };
};
