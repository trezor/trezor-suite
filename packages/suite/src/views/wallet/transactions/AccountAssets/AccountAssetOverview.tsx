import { Nfts } from '@suite/nfts';
import { type AccountKey } from '@suite-common/wallet-types';
import { Column } from '@trezor/components';

import { AccountAssetBalance } from './AccountAssetBalance';
import { AccountAssetTable } from './AccountAssetTable';

type AccountAssetOverviewProps = {
    accountKey: AccountKey;
};

/** The account as Home shows the wallet: its worth, each asset and its NFTs. */
export const AccountAssetOverview = ({ accountKey }: AccountAssetOverviewProps) => (
    <Column gap={16} alignItems="stretch" data-testid="@wallet/account-assets">
        <AccountAssetBalance accountKey={accountKey} />
        <AccountAssetTable key={accountKey} accountKey={accountKey} />
        <Nfts key={accountKey} accountKey={accountKey} />
    </Column>
);
