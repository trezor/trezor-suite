import {
    selectListedWalletAssetContractAddress,
    selectWalletAssetAccounts,
} from '@suite-common/assets';
import { type WalletAssetKey } from '@suite-common/wallet-core';
import { BigNumber } from '@trezor/utils';

import { ReserveBanner } from '#src/components/wallet/WalletLayout/AccountBanners/ReserveBanner';
import { useSelector } from '#src/hooks/suite/useSelector';

type AssetDetailReserveBannerProps = {
    assetKey: WalletAssetKey;
};

export const AssetDetailReserveBanner = ({ assetKey }: AssetDetailReserveBannerProps) => {
    // The reserve is the same for every account of a network, so one banner covers them all.
    const accountBelowReserve = useSelector(state =>
        selectListedWalletAssetContractAddress(state, assetKey) === undefined
            ? selectWalletAssetAccounts(state, assetKey).find(
                  account =>
                      account.misc !== undefined &&
                      'reserve' in account.misc &&
                      new BigNumber(account.balance).isLessThan(account.misc.reserve),
              )
            : undefined,
    );

    return <ReserveBanner account={accountBelowReserve} />;
};
