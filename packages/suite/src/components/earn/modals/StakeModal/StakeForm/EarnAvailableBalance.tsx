import React from 'react';

import { BaseCurrencyValue, FormattedCryptoAmount } from '@suite/amount';
import { Translation } from '@suite/intl';
import { InfoItem, Row, Text } from '@trezor/components';
import { type NetworkSymbol } from '@trezor/network-module-types';

type EarnAvailableBalanceProps = {
    formattedBalance: string;
    symbol: NetworkSymbol;
};

export const EarnAvailableBalance = ({ formattedBalance, symbol }: EarnAvailableBalanceProps) => (
    <InfoItem label={<Translation id="TR_EARN_STAKING_AVAILABLE" />}>
        <Row justifyContent="space-between">
            <FormattedCryptoAmount
                data-testid="@staking/available-balance"
                value={formattedBalance}
                networkSymbol={symbol}
            />{' '}
            <BaseCurrencyValue
                data-testid="@staking/base-currency-value"
                amount={formattedBalance}
                symbol={symbol}
                showApproximationIndicator
            >
                {({ value }) =>
                    value ? (
                        <Text typographyStyle="body-xs" intent="neutral" priority="secondary">
                            {value}
                        </Text>
                    ) : null
                }
            </BaseCurrencyValue>
        </Row>
    </InfoItem>
);
