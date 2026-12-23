import { AssetPriceChart, AssetPriceChartRangeSelector } from '@suite/price-chart';
import { type TokenAddress } from '@suite-common/tokens';
import { Card, Column, Row } from '@trezor/components';
import { type NetworkSymbol } from '@trezor/network-module-types';

type AssetPriceChartCardProps = {
    networkSymbol: NetworkSymbol;
    contractAddress: TokenAddress | undefined;
};

/** Suite's price chart with its range picker. */
export const AssetPriceChartCard = ({
    networkSymbol,
    contractAddress,
}: AssetPriceChartCardProps) => (
    <Card data-testid="@north-star/asset-page/chart">
        <Column gap={16} alignItems="stretch">
            <Row justifyContent="flex-end">
                <AssetPriceChartRangeSelector
                    networkSymbol={networkSymbol}
                    tokenContract={contractAddress}
                />
            </Row>
            <AssetPriceChart networkSymbol={networkSymbol} tokenContract={contractAddress} />
        </Column>
    </Card>
);
