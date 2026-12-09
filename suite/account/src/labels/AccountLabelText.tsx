import { type Account } from '@suite-common/wallet-types';

import { useAccountLabel } from './useAccountLabel';

type AccountLabelTextProps = {
    account: Omit<Account, 'accountLabel'>;
};

/**
 * The account's label as bare text, to sit inside a sentence or a title: its label from labeling or
 * Suite Sync, else the default one. `AccountLabel` lays it out as a block of its own.
 */
export const AccountLabelText = ({ account }: AccountLabelTextProps) => {
    const { label } = useAccountLabel({ account });

    return label;
};
