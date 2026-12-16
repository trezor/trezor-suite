import { useIntl } from 'react-intl';

import { AccountLabelText } from '@suite/account';
import { Translation } from '@suite/intl';
import { selectWalletAssetBelowReserveAccounts } from '@suite-common/assets';
import { getNetwork } from '@suite-common/wallet-config';
import { type WalletAssetKey } from '@suite-common/wallet-core';
import { type NetworkSymbol } from '@trezor/network-module-types';

import { ReserveWarning } from '#src/components/wallet/WalletLayout/AccountBanners/ReserveBanner';
import { useSelector } from '#src/hooks/suite/useSelector';

type AssetDetailReserveBannerProps = {
    assetKey: WalletAssetKey;
    networkSymbol: NetworkSymbol;
};

export const AssetDetailReserveBanner = ({
    assetKey,
    networkSymbol,
}: AssetDetailReserveBannerProps) => {
    const intl = useIntl();
    const accounts = useSelector(state => selectWalletAssetBelowReserveAccounts(state, assetKey));

    if (accounts.length === 0) return null;

    const { name, networkType } = getNetwork(networkSymbol);

    return (
        <ReserveWarning
            networkType={networkType}
            description={
                <Translation
                    id="TR_ASSET_DETAIL_RESERVE_BANNER"
                    values={{
                        count: accounts.length,
                        networkName: name,
                        accounts: intl.formatList(
                            accounts.map(account => (
                                <AccountLabelText key={account.key} account={account} />
                            )),
                            { type: 'conjunction', style: 'long' },
                        ),
                    }}
                />
            }
        />
    );
};
