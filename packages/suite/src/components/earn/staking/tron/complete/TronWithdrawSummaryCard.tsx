import { Translation } from '@suite/intl';
import { Column, Row, Text } from '@trezor/components';
import { TokenIcon } from '@trezor/product-components';

import { EarnFlowStatusCard } from '#src/components/earn/common/EarnFlowStatusCard';
import { BaseCurrencyValue } from '#src/components/suite/BaseCurrencyValue';
import { FormattedCryptoAmount } from '#src/components/suite/FormattedCryptoAmount';

import { useTronStakeContext } from '../TronStakeContext';
import { TronStakeInfoRow } from '../TronStakeInfoRow';

export const TronWithdrawSummaryCard = () => {
    const { account, actions } = useTronStakeContext();
    const amount = actions.submitted?.amount ?? '';

    return (
        <EarnFlowStatusCard data-testid="@staking/tron-complete/summary-card">
            <TronStakeInfoRow label={<Translation id="TR_EARN_TRON_WITHDRAWN" />}>
                <Row alignItems="center" gap={8}>
                    <TokenIcon networkSymbol={account.symbol} size={24} />
                    <Column gap={2} alignItems="flex-end">
                        <Text
                            typographyStyle="body-md-strong"
                            data-testid="@staking/tron-complete/withdrawn-amount"
                        >
                            <FormattedCryptoAmount value={amount} networkSymbol={account.symbol} />
                        </Text>
                        <Text typographyStyle="body-sm" intent="neutral" priority="secondary">
                            <BaseCurrencyValue
                                amount={amount}
                                symbol={account.symbol}
                                showApproximationIndicator
                            />
                        </Text>
                    </Column>
                </Row>
            </TronStakeInfoRow>
        </EarnFlowStatusCard>
    );
};
