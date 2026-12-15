import { useSelector } from 'react-redux';

import {
    type AssetTableState,
    selectNetworkFiatValue,
    selectNetworkName,
} from '@suite-common/assets';
import { type DeviceKey } from '@suite-common/suite-types';
import { asBaseCurrencyAmount } from '@suite-common/wallet-types';
import { HStack, Text } from '@suite-native/atoms';
import { BaseCurrencyAmountFormatter } from '@suite-native/formatters';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { BigNumber } from '@trezor/utils';

type PortfolioAssetNetworkHeaderProps = {
    deviceKey: DeviceKey | undefined;
    symbol: NetworkSymbol;
};

export const PortfolioAssetNetworkHeader = ({
    deviceKey,
    symbol,
}: PortfolioAssetNetworkHeaderProps) => {
    const name = useSelector((state: AssetTableState) => selectNetworkName(state, symbol));
    const fiatValue = useSelector((state: AssetTableState) =>
        selectNetworkFiatValue(state, symbol, deviceKey),
    );

    return (
        <HStack
            alignItems="center"
            justifyContent="space-between"
            spacing="sp8"
            paddingHorizontal="sp16"
            paddingTop="sp12"
            paddingBottom="sp4"
            testID={`@home/portfolio-assets/network/${symbol}`}
        >
            <Text variant="body-xs" color="contentSecondary" numberOfLines={1}>
                {name ?? symbol.toUpperCase()}
            </Text>
            {fiatValue !== undefined && (
                <BaseCurrencyAmountFormatter
                    value={asBaseCurrencyAmount(new BigNumber(fiatValue))}
                    variant="body-xs"
                    color="contentTertiary"
                />
            )}
        </HStack>
    );
};
