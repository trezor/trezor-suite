import { type ReactNode } from 'react';

import { AssetFiatValue, AssetValue } from '@suite/assets';
import { type TokenAddress } from '@suite-common/tokens';
import { asBaseCurrencyAmount } from '@suite-common/wallet-types';
import { asAmountUnit } from '@suite-common/wallet-utils';
import { Card, Column, Text } from '@trezor/components';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { type BigNumber } from '@trezor/utils';

type AssetBalanceCardProps = {
    label: ReactNode;
    networkSymbol: NetworkSymbol;
    contractAddress: TokenAddress | undefined;
    amount: BigNumber;
    fiatValue: BigNumber | undefined;
};

/** How much of the asset is held: the fiat value with the exact crypto amount under it. */
export const AssetBalanceCard = ({
    label,
    networkSymbol,
    contractAddress,
    amount,
    fiatValue,
}: AssetBalanceCardProps) => {
    const cryptoAmount = (
        <AssetValue
            amount={asAmountUnit(amount)}
            networkSymbol={networkSymbol}
            contractAddress={contractAddress}
        />
    );

    return (
        <Card data-testid="@north-star/asset-page/balance">
            <Column gap={4} alignItems="flex-start">
                <Text typographyStyle="body-sm" color="contentSecondary">
                    {label}
                </Text>
                <Text as="div" typographyStyle="headline-sm">
                    {fiatValue === undefined ? (
                        cryptoAmount
                    ) : (
                        <AssetFiatValue amount={asBaseCurrencyAmount(fiatValue)} />
                    )}
                </Text>
                {fiatValue !== undefined && (
                    <Text as="div" typographyStyle="body-md" color="contentSecondary">
                        {cryptoAmount}
                    </Text>
                )}
            </Column>
        </Card>
    );
};
