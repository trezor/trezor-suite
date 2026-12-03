import { useSelector } from 'react-redux';

import { HiddenPlaceholder } from '@suite/discreet-mode';
import { useFormatters } from '@suite-common/formatters';
import { type TokenSymbol } from '@suite-common/tokens';
import { selectBaseCurrency } from '@suite-common/wallet-core';
import { type BaseCurrencyAmount } from '@suite-common/wallet-types';
import { Column, Text } from '@trezor/components';
import { type NetworkSymbol } from '@trezor/network-module-types';

type StakingPositionAmountProps = {
    cryptoAmount: string;
    fiatAmount: BaseCurrencyAmount | null;
    symbol?: NetworkSymbol | TokenSymbol | undefined;
    'data-testid'?: string;
};

export const StakingPositionAmount = ({
    cryptoAmount,
    fiatAmount,
    symbol,
    'data-testid': dataTestId,
}: StakingPositionAmountProps) => {
    const baseCurrency = useSelector(selectBaseCurrency);
    const { BaseCurrencyAmountFormatter, CryptoAmountFormatter } = useFormatters();

    return (
        <Column alignItems="flex-end" gap={0} data-testid={dataTestId}>
            {fiatAmount !== null && (
                <Text typographyStyle="body-sm-strong">
                    <HiddenPlaceholder>
                        <BaseCurrencyAmountFormatter
                            currency={baseCurrency.toUpperCase()}
                            value={fiatAmount}
                        />
                    </HiddenPlaceholder>
                </Text>
            )}

            <Text
                typographyStyle="body-xs"
                intent="neutral"
                priority="secondary"
                data-testid={dataTestId && `${dataTestId}/crypto`}
            >
                <HiddenPlaceholder>
                    <CryptoAmountFormatter
                        value={cryptoAmount}
                        symbol={symbol}
                        isBalance
                        withSymbol
                        formatStyle="compact-balance"
                    />
                </HiddenPlaceholder>
            </Text>
        </Column>
    );
};
