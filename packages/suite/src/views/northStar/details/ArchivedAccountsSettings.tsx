import { useSelector } from 'react-redux';

import { Translation } from '@suite/intl';
import { Column } from '@trezor/components';
import { SectionItem } from '@trezor/product-components';

import { ArchivedAccountRow } from './ArchivedAccountRow';
import {
    type MultichainAccountsRootState,
    selectArchivedMultichainAccounts,
} from '../multichainAccounts/multichainAccountSelectors';

/**
 * Archived multi-chain accounts of the wallet on screen, each with "Recover", so archiving never
 * loses an account. Nothing is shown while there is none.
 */
export const ArchivedAccountsSettings = () => {
    const archivedAccounts = useSelector((state: MultichainAccountsRootState) =>
        selectArchivedMultichainAccounts(state),
    );

    if (archivedAccounts.length === 0) {
        return null;
    }

    return (
        <SectionItem
            title={<Translation id="TR_NS_ARCHIVED_ACCOUNTS" />}
            description={<Translation id="TR_NS_ARCHIVED_ACCOUNTS_DESCRIPTION" />}
            data-testid="@north-star/settings/archived-accounts"
            actions={
                <Column gap={12} alignItems="stretch" minWidth={280}>
                    {archivedAccounts.map(account => (
                        <ArchivedAccountRow
                            key={account.id}
                            multichainAccountId={account.id}
                            name={account.name}
                            icon={account.icon}
                            colour={account.colour}
                            number={account.number}
                        />
                    ))}
                </Column>
            }
        />
    );
};
