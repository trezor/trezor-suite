import { type Account } from '@suite-common/wallet-types';

import { useAccountLabel } from './useAccountLabel';

type AccountLabelTextProps = {
    account: Omit<Account, 'accountLabel'>;
};

export const AccountLabelText = ({ account }: AccountLabelTextProps) => {
    const { label } = useAccountLabel({ account });

    return label;
};
