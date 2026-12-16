import { HiddenPlaceholder, RedactNumericalValue } from '@suite/discreet-mode';
import { Translation } from '@suite/intl';
import { type TokenSymbol } from '@suite-common/tokens';
import { Column, Paragraph } from '@trezor/components';

import { EarnRewardsAmount } from '../common/EarnRewardsAmount';

type EarnYieldYearlyRewardsProps = {
    symbol: TokenSymbol;
    rewards: string;
    apy: number | null;
    tokenDecimals: number;
    hasDisplayableDepositedAmount: boolean;
    formattedDepositedAmount: string;
    displaySymbol: string;
};

export const EarnYieldYearlyRewards = ({
    symbol,
    rewards,
    apy,
    tokenDecimals,
    hasDisplayableDepositedAmount,
    formattedDepositedAmount,
    displaySymbol,
}: EarnYieldYearlyRewardsProps) => (
    <Column gap={4}>
        <EarnRewardsAmount
            data-testid="@earn/dashboard/yearly-rewards/amount"
            symbol={symbol}
            rewards={rewards}
            apy={apy}
            tokenDecimals={tokenDecimals}
        />

        {hasDisplayableDepositedAmount && (
            <Paragraph
                typographyStyle="body-sm"
                intent="neutral"
                priority="secondary"
                data-testid="@earn/dashboard/deposited-amount"
            >
                <HiddenPlaceholder>
                    <Translation
                        id="TR_EARN_YIELD_DASHBOARD_DEPOSITED"
                        values={{
                            amount: (
                                <RedactNumericalValue wholeValue value={formattedDepositedAmount} />
                            ),
                            displaySymbol,
                        }}
                    />
                </HiddenPlaceholder>
            </Paragraph>
        )}
    </Column>
);
