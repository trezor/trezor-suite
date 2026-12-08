import { selectWalletAssetAccounts } from '@suite-common/assets';
import { type WalletAssetKey } from '@suite-common/wallet-core';

import { ReserveBanner } from '#src/components/wallet/WalletLayout/AccountBanners/ReserveBanner';
import { useSelector } from '#src/hooks/suite/useSelector';

type AssetDetailAccountBannersProps = {
    assetKey: WalletAssetKey;
};

/** The banners of the account page, for each account the asset is held in. */
export const AssetDetailAccountBanners = ({ assetKey }: AssetDetailAccountBannersProps) => {
    const accounts = useSelector(state => selectWalletAssetAccounts(state, assetKey));

    return accounts.map(account => <ReserveBanner key={account.key} account={account} />);
};
