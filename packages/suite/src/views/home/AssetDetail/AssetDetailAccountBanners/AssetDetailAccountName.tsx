import { useAccountLabel } from '@suite/account';
import { type Account } from '@suite-common/wallet-types';

type AssetDetailAccountNameProps = {
    account: Account;
};

/** The account's name as plain text: its label from labeling or Suite Sync, else the default one. */
export const AssetDetailAccountName = ({ account }: AssetDetailAccountNameProps) => {
    const { label } = useAccountLabel({ account });

    return label;
};
