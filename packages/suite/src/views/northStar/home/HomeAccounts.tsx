import { Translation } from '@suite/intl';
import { Column } from '@trezor/components';

import { MultichainAccountRow } from './MultichainAccountRow';
import { NewAccountButton } from './NewAccountButton';
import { SectionHeading } from '../common/SectionHeading';
import { type MultichainAccountId } from '../multichainAccounts/multichainAccountTypes';

type HomeAccountsProps = {
    multichainAccountIds: readonly MultichainAccountId[];
};

/** The list of accounts on Home. Each one opens in place. */
export const HomeAccounts = ({ multichainAccountIds }: HomeAccountsProps) => (
    <Column gap={8} alignItems="stretch" data-testid="@north-star/home/accounts">
        <SectionHeading count={multichainAccountIds.length} action={<NewAccountButton />}>
            <Translation id="TR_NS_ACCOUNTS" />
        </SectionHeading>
        <Column gap={4} alignItems="stretch">
            {multichainAccountIds.map(id => (
                <MultichainAccountRow key={id} multichainAccountId={id} />
            ))}
        </Column>
    </Column>
);
