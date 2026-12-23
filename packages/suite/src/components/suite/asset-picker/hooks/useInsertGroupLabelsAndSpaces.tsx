import { useMemo } from 'react';
import { useSelector } from 'react-redux';

import { AccountLabel } from '@suite/account';
import { selectIsEvmAccountEnabled } from '@suite-common/wallet-core';

import { groupAccountItems } from '#src/utils/wallet/groupAccountItems';

import { type AssetPickerListItem, type AssetPickerOption } from '../types';

export function useInsertGroupLabelsAndSpaces(
    accountsWithTokens: AssetPickerOption[],
): AssetPickerListItem[] {
    const evmEnabled = useSelector(selectIsEvmAccountEnabled);

    return useMemo(() => {
        const list: AssetPickerListItem[] = [];

        for (const group of groupAccountItems(accountsWithTokens, evmEnabled)) {
            if (list.length > 0) {
                list.push({ type: 'group-space', size: 'md' });
            }

            list.push({
                type: 'group-label',
                label: (
                    <AccountLabel
                        account={group[0].account}
                        showAccountTypeBadge
                        accountTypeBadgeSize="small"
                    />
                ),
            });
            for (const item of group) {
                list.push(item);
            }
        }

        return list;
    }, [accountsWithTokens, evmEnabled]);
}
