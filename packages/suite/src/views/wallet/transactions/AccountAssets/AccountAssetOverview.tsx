import { Nfts } from '@suite/nfts';
import { type DeviceKey } from '@suite-common/suite-types';
import { selectAccountByKey } from '@suite-common/wallet-core';
import { type AccountKey } from '@suite-common/wallet-types';
import { Column } from '@trezor/components';

import { useChangeNftCollectionVisibility } from '#src/components/wallet/assets/useChangeNftCollectionVisibility';
import { useReportNftsToggle } from '#src/components/wallet/assets/useReportNftsToggle';
import { useSelector } from '#src/hooks/suite/useSelector';

import { AccountAssetBalance } from './AccountAssetBalance';
import { AccountAssetTable } from './AccountAssetTable';

type AccountAssetOverviewProps = {
    accountKey: AccountKey;
    deviceKey: DeviceKey | undefined;
};

/** The account as Home shows the wallet: its worth, each asset and its NFTs. */
export const AccountAssetOverview = ({ accountKey, deviceKey }: AccountAssetOverviewProps) => {
    const networkSymbol = useSelector(state => selectAccountByKey(state, accountKey)?.symbol);
    const reportNftsToggle = useReportNftsToggle({ from: 'account-overview', networkSymbol });

    const changeCollectionVisibility = useChangeNftCollectionVisibility('account-overview');

    return (
        <Column gap={16} alignItems="stretch" data-testid="@wallet/account-assets">
            <AccountAssetBalance accountKey={accountKey} />
            <AccountAssetTable accountKey={accountKey} deviceKey={deviceKey} />
            <Nfts
                key={accountKey}
                accountKey={accountKey}
                deviceKey={deviceKey}
                onToggle={reportNftsToggle}
                onVisibilityChange={changeCollectionVisibility}
            />
        </Column>
    );
};
