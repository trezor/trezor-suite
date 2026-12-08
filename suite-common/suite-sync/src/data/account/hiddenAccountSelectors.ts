import {
    type SuiteSyncAccountId,
    createSuiteSyncAccountId,
} from '@suite-common/suite-sync-storage';
import { type Account } from '@suite-common/wallet-types';
import { type StaticSessionId } from '@trezor/connect';
import { createWeakMapSelector } from '@trezor/redux-utils';

import { type SuiteSyncDataRootState } from '../suiteSyncDataReducer';
import { selectSuiteSyncAccounts } from './selectSuiteSyncAccounts';

type HiddenAccountCandidate = Pick<Account, 'descriptor' | 'symbol'>;

const createMemoizedSelector = createWeakMapSelector.withTypes<SuiteSyncDataRootState>();

/** Shared empty set, so selectors that hide nothing keep returning the same reference. */
export const NO_HIDDEN_ACCOUNT_IDS: ReadonlySet<SuiteSyncAccountId> = new Set();

/**
 * Suite Sync ids of the wallet's accounts the user hid. Empty while the wallet's Suite Sync data
 * is not loaded, so accounts stay shown until it is.
 */
export const selectSuiteSyncHiddenAccountIds = createMemoizedSelector(
    [
        (state: SuiteSyncDataRootState, deviceStaticSessionId: StaticSessionId | null) =>
            selectSuiteSyncAccounts(state, deviceStaticSessionId),
    ],
    (suiteSyncAccounts): ReadonlySet<SuiteSyncAccountId> => {
        const hiddenAccountIds = suiteSyncAccounts
            .filter(suiteSyncAccount => suiteSyncAccount.isHidden === true)
            .map(suiteSyncAccount => suiteSyncAccount.id);

        return hiddenAccountIds.length > 0 ? new Set(hiddenAccountIds) : NO_HIDDEN_ACCOUNT_IDS;
    },
);

export const getIsAccountHidden = (
    account: HiddenAccountCandidate,
    hiddenAccountIds: ReadonlySet<SuiteSyncAccountId>,
) => hiddenAccountIds.has(createSuiteSyncAccountId(account.descriptor, account.symbol));

/** Keeps the input array when nothing is hidden, so memoized consumers do not recompute. */
export const filterOutHiddenAccounts = <TAccount extends HiddenAccountCandidate>(
    accounts: readonly TAccount[],
    hiddenAccountIds: ReadonlySet<SuiteSyncAccountId>,
): readonly TAccount[] => {
    if (hiddenAccountIds.size === 0) return accounts;

    return accounts.filter(account => !getIsAccountHidden(account, hiddenAccountIds));
};

type PickableAccountCandidate = HiddenAccountCandidate & Pick<Account, 'deviceState'>;

const getAccountGroupKey = ({ deviceState, symbol }: PickableAccountCandidate) =>
    `${deviceState}:${symbol}`;

/**
 * Leaves out the hidden accounts of each wallet's network that has a shown account in the list.
 * Pickers offer the hidden accounts of a network whose accounts are all hidden, so the user is
 * not stuck.
 */
export const filterOutHiddenAccountsIfAnyShown = <TAccount extends PickableAccountCandidate>(
    accounts: readonly TAccount[],
    hiddenAccountIds: ReadonlySet<SuiteSyncAccountId>,
): readonly TAccount[] => {
    if (hiddenAccountIds.size === 0) return accounts;

    const groupsWithShownAccount = new Set(
        accounts
            .filter(account => !getIsAccountHidden(account, hiddenAccountIds))
            .map(getAccountGroupKey),
    );
    const pickableAccounts = accounts.filter(
        account =>
            !groupsWithShownAccount.has(getAccountGroupKey(account)) ||
            !getIsAccountHidden(account, hiddenAccountIds),
    );

    return pickableAccounts.length === accounts.length ? accounts : pickableAccounts;
};
