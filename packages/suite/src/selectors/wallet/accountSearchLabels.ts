import { type SelectAccountLabelState } from '@suite/account';
import { selectAccountLabelsLegacy, selectIsLegacyLabelingVisible } from '@suite/metadata';
import {
    selectIsSuiteSyncEnabled,
    selectVisibleDeviceAccountsWithSuiteSyncLabel,
} from '@suite-common/suite-sync';
import {
    type WalletCoreCompoundRootState,
    selectEvmAccountsByKey,
} from '@suite-common/wallet-core';
import { type Account, type AccountKey } from '@suite-common/wallet-types';

type AccountLabels = Record<string, string | undefined>;

export const getAccountSearchLabels = (
    labels: AccountLabels,
    groups: ReadonlyMap<AccountKey, Account[]>,
) => {
    const result = { ...labels };

    // Resolve the same first named member as the header before filtering by network.
    for (const members of new Set(groups.values())) {
        const owner = members.find(member => labels[member.key]);
        if (!owner) continue;

        for (const member of members) {
            result[member.key] = labels[owner.key];
        }
    }

    return result;
};

export const selectAccountSearchLabels = (
    state: SelectAccountLabelState & WalletCoreCompoundRootState,
) => {
    const labels: AccountLabels = {};
    if (selectIsSuiteSyncEnabled(state)) {
        for (const account of selectVisibleDeviceAccountsWithSuiteSyncLabel(state)) {
            if (account.label) labels[account.key] = account.label;
        }
    } else if (selectIsLegacyLabelingVisible(state)) {
        Object.assign(labels, selectAccountLabelsLegacy(state));
    }

    return getAccountSearchLabels(labels, selectEvmAccountsByKey(state));
};
