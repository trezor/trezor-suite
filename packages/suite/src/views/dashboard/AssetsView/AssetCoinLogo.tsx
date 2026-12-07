import { selectLanguage } from '@suite/settings';
import {
    type AssetFiatBalance,
    type AssetFiatBalanceWithPercentage,
    calculateAssetsPercentage,
} from '@suite-common/assets';
import { selectNetworkColor } from '@suite-common/networks';
import { localizePercentage } from '@suite-common/wallet-utils';
import { Row, Skeleton, Tooltip } from '@trezor/components';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { AssetShareIndicator } from '@trezor/product-components';

import { useSelector } from '#src/hooks/suite/useSelector';

type AssetCoinLogoProps = {
    symbol: NetworkSymbol;
    assetsFiatBalances?: AssetFiatBalance[];
    index?: number;
};

export const AssetCoinLogo = ({ symbol, assetsFiatBalances, index }: AssetCoinLogoProps) => {
    const locale = useSelector(selectLanguage);
    const networkColor = useSelector(state => selectNetworkColor(state, symbol));

    const assetPercentage = assetsFiatBalances
        ? calculateAssetsPercentage(assetsFiatBalances).find(
              (asset: AssetFiatBalanceWithPercentage) => asset.symbol === symbol,
          )?.fiatPercentage
        : undefined;

    return (
        <Row justifyContent="center">
            <Tooltip
                content={localizePercentage({
                    valueInFraction: (assetPercentage ?? 0) / 100,
                    locale,
                    numDecimals: 2,
                })}
                cursor="pointer"
            >
                <AssetShareIndicator
                    networkSymbol={symbol}
                    networkColor={networkColor ?? 'transparent'}
                    size={24}
                    percentageShare={assetPercentage}
                    index={index}
                />
            </Tooltip>
        </Row>
    );
};

type AssetCoinLogoSkeletonProps = {
    animate?: boolean;
};

export const AssetCoinLogoSkeleton = ({ animate }: AssetCoinLogoSkeletonProps) => (
    <Row alignItems="center" justifyContent="center">
        <Skeleton type="circle" animate={animate} size={44} />
    </Row>
);
