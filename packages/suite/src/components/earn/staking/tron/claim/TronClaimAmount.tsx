import { BaseCurrencyValue, FormattedCryptoAmount } from '@suite/amount';
import { Translation } from '@suite/intl';
import { formatStakingAmount, useStakingAccountPosition } from '@suite-common/earn-staking';
import { Card, Column, Row, Text } from '@trezor/components';
import { TokenIcon } from '@trezor/product-components';

import { useTronStakeContext } from '../TronStakeContext';
import { TronStakeInfoRow } from '../TronStakeInfoRow';

export const TronClaimAmount = () => {
    const { account, actions } = useTronStakeContext();

    const { totals } = useStakingAccountPosition(account.key);

    const reward =
        actions.submitted?.amount ??
        formatStakingAmount({ amount: totals.rewards, networkSymbol: account.symbol });

    return (
        <Card paddingType="none">
            <TronStakeInfoRow label={<Translation id="AMOUNT" />}>
                <Row alignItems="center" gap={8}>
                    <TokenIcon networkSymbol={account.symbol} size={24} />
                    <Column gap={2} alignItems="flex-end">
                        <Text
                            typographyStyle="body-md-strong"
                            data-testid="@staking/tron-claim/amount"
                        >
                            <FormattedCryptoAmount value={reward} networkSymbol={account.symbol} />
                        </Text>
                        <Text typographyStyle="body-sm" intent="neutral" priority="secondary">
                            <BaseCurrencyValue
                                amount={reward}
                                symbol={account.symbol}
                                showApproximationIndicator
                            />
                        </Text>
                    </Column>
                </Row>
            </TronStakeInfoRow>
        </Card>
    );
};
