import { AssetSymbol } from '@suite/assets';
import { HiddenPlaceholder, RedactNumericalValue } from '@suite/discreet-mode';
import { Translation } from '@suite/intl';
import { Column, Paragraph } from '@trezor/components';
import { type NetworkSymbol } from '@trezor/network-module-types';

import { EarnRewardsAmount } from '../common/EarnRewardsAmount';

type EarnStakingCurrentRewardsProps = {
    symbol: NetworkSymbol;
    rewards: string;
    apy: number | null;
    isStakingActive: boolean;
    formattedStakingBalance: string;
};

export const EarnStakingCurrentRewards = ({
    symbol,
    rewards,
    apy,
    isStakingActive,
    formattedStakingBalance,
}: EarnStakingCurrentRewardsProps) => (
    <Column alignItems="flex-start" gap={4}>
        <EarnRewardsAmount
            symbol={symbol}
            rewards={isStakingActive ? rewards : '0'}
            apy={apy}
            data-testid="@earn/dashboard/current-rewards"
        />

        {isStakingActive && (
            <Paragraph
                typographyStyle="body-sm"
                intent="neutral"
                priority="secondary"
                data-testid="@earn/dashboard/staked-amount"
            >
                <HiddenPlaceholder>
                    <Translation
                        id="TR_EARN_STAKING_DASHBOARD_STAKED"
                        values={{
                            amount: (
                                <RedactNumericalValue wholeValue value={formattedStakingBalance} />
                            ),
                            displaySymbol: <AssetSymbol networkSymbol={symbol} />,
                        }}
                    />
                </HiddenPlaceholder>
            </Paragraph>
        )}
    </Column>
);
