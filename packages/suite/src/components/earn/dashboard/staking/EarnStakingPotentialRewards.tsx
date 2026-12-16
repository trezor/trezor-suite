import { AssetSymbol } from '@suite/assets';
import { HiddenPlaceholder, RedactNumericalValue } from '@suite/discreet-mode';
import { Translation } from '@suite/intl';
import { Column, Paragraph } from '@trezor/components';
import { type NetworkSymbol } from '@trezor/network-module-types';

import { EarnRewardsAmount } from '../common/EarnRewardsAmount';

type EarnStakingPotentialRewardsProps = {
    symbol: NetworkSymbol;
    rewards: string;
    apy: number | null;
    isCardanoNetworkType: boolean;
    formattedAccountBalance: string;
};

export const EarnStakingPotentialRewards = ({
    symbol,
    rewards,
    apy,
    isCardanoNetworkType,
    formattedAccountBalance,
}: EarnStakingPotentialRewardsProps) => (
    <Column gap={4}>
        {apy && <EarnRewardsAmount symbol={symbol} rewards={rewards} apy={apy} intent="brand" />}

        {!isCardanoNetworkType && apy && (
            <Paragraph typographyStyle="body-sm" intent="neutral" priority="secondary">
                <HiddenPlaceholder>
                    <Translation
                        id="TR_EARN_STAKING_DASHBOARD_IF_YOU_ADD"
                        values={{
                            amount: (
                                <RedactNumericalValue wholeValue value={formattedAccountBalance} />
                            ),
                            displaySymbol: <AssetSymbol networkSymbol={symbol} />,
                        }}
                    />
                </HiddenPlaceholder>
            </Paragraph>
        )}
    </Column>
);
