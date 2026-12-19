import { type ComponentProps } from 'react';

import { BaseCurrencyValue } from '@suite/amount';
import { AssetIcon, AssetName } from '@suite/assets';
import { useFormatters } from '@suite-common/formatters';
import { Column, type FlexProps, Row, Text } from '@trezor/components';

import { CryptoAmount } from '../CryptoAmount/CryptoAmount';

type AssetIdentity = Pick<ComponentProps<typeof AssetIcon>, 'networkSymbol' | 'contractAddress'>;

export type AssetAmountRowProps = Pick<FlexProps, 'padding'> & {
    asset: AssetIdentity & { showNetworkIcon: boolean };
    currencyInfo: Partial<AssetIdentity>;
    amount: string;
    testIdPrefix: string;
};

export const AssetAmountRow = ({
    asset,
    currencyInfo,
    amount,
    testIdPrefix,
    padding,
}: AssetAmountRowProps) => {
    const { NetworkNameFormatter } = useFormatters();

    return (
        <Row padding={padding} gap={8} justifyContent="space-between">
            <Row gap={8} alignItems="center">
                <AssetIcon size={40} {...asset} />
                <Column alignItems="start">
                    <Text data-testid={`${testIdPrefix}-asset-name`}>
                        <AssetName
                            networkSymbol={asset.networkSymbol}
                            contractAddress={asset.contractAddress}
                        />
                    </Text>
                    {asset.showNetworkIcon && (
                        <Text
                            intent="neutral"
                            priority="secondary"
                            typographyStyle="body-sm"
                            data-testid={`${testIdPrefix}-network-name`}
                        >
                            <NetworkNameFormatter value={asset.networkSymbol} />
                        </Text>
                    )}
                </Column>
            </Row>
            <Column alignItems="flex-end">
                <CryptoAmount
                    amount={amount}
                    networkSymbol={currencyInfo.networkSymbol}
                    contractAddress={currencyInfo.contractAddress}
                />
                {!!currencyInfo.networkSymbol && (
                    <Text intent="neutral" priority="secondary" typographyStyle="body-sm">
                        <BaseCurrencyValue
                            amount={amount}
                            symbol={currencyInfo.networkSymbol}
                            rateType="current"
                            tokenAddress={currencyInfo.contractAddress}
                            showApproximationIndicator
                        />
                    </Text>
                )}
            </Column>
        </Row>
    );
};
