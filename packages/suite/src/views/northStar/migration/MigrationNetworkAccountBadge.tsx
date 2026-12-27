import { useAccountLabel } from '@suite/account';
import { type Account } from '@suite-common/wallet-types';
import { Badge } from '@trezor/components';

type MigrationNetworkAccountBadgeProps = {
    account: Account;
};

/** A network account under the name the user knows it by: their own label, or Suite's default. */
export const MigrationNetworkAccountBadge = ({ account }: MigrationNetworkAccountBadgeProps) => {
    const { label } = useAccountLabel({ account });

    return <Badge size="medium">{label}</Badge>;
};
