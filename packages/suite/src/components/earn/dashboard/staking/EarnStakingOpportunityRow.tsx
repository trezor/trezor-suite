import { injectDesktopAnalytics } from '@suite/analytics';
import { AssetName } from '@suite/assets';
import { events } from '@suite-common/analytics';
import { selectStakingPotentialRewards } from '@suite-common/earn';
import { useStakingRate } from '@suite-common/earn-staking';
import { type StakingProductDescriptor } from '@suite-common/earn-staking-common';
import { selectVisibleDeviceAccountsByNetworkSymbol } from '@suite-common/wallet-core';
import { Skeleton } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';

import { useSelector } from '#src/hooks/suite/useSelector';

import { EarnStakingRateTooltip } from './EarnStakingRateTooltip';
import { useOpenStakingOpportunity } from './useOpenStakingOpportunity';
import { useReportStakingNavigation } from '../../staking/useReportStakingNavigation';
import { EarnOpportunityPotentialRewards } from '../common/EarnOpportunityPotentialRewards';
import { EarnOpportunityRow } from '../common/EarnOpportunityRow';
import { EarnSelectAccountModal } from '../common/EarnSelectAccountModal';
import { useEarnAccountChoice } from '../common/useEarnAccountChoice';

type EarnStakingOpportunityRowProps = {
    descriptor: StakingProductDescriptor;
};

export const EarnStakingOpportunityRow = ({ descriptor }: EarnStakingOpportunityRowProps) => {
    const { id, name, networkSymbol } = descriptor;

    const { analytics } = useServices(injectDesktopAnalytics);
    const reportStakingNavigation = useReportStakingNavigation();
    const openStakingOpportunity = useOpenStakingOpportunity();

    const accounts = useSelector(state =>
        selectVisibleDeviceAccountsByNetworkSymbol(state, networkSymbol),
    );
    const { rate, rateKind, isPending: isRatePending } = useStakingRate({ productId: id });
    const potentialRewards = useSelector(state =>
        selectStakingPotentialRewards(state, descriptor, rate),
    );

    const accountChoice = useEarnAccountChoice({
        accounts,
        onOpen: openStakingOpportunity,
        onChoiceCancel: () =>
            reportStakingNavigation('choose-account-sheet', networkSymbol, 'cancel'),
    });

    const handleClick = () => {
        analytics.report({
            type: events.earnTilePressedEvent.name,
            payload: { id: networkSymbol, asset: networkSymbol, type: 'staking' },
        });
        accountChoice.enter();
    };

    return (
        <>
            <EarnOpportunityRow
                networkSymbol={networkSymbol}
                name={<AssetName networkSymbol={networkSymbol} />}
                description={name}
                rate={
                    isRatePending ? (
                        <Skeleton width={72} height={20} animate />
                    ) : (
                        <EarnStakingRateTooltip
                            networkSymbol={networkSymbol}
                            rateKind={rateKind}
                            rate={rate}
                            typographyStyle="body-md"
                            dataTestId="@earn/dashboard/staking-rate"
                            withRateKind
                        />
                    )
                }
                potentialRewards={
                    <EarnOpportunityPotentialRewards
                        labelId="TR_EARN_DASHBOARD_TABLE_POTENTIAL_REWARDS"
                        networkSymbol={networkSymbol}
                        rewards={potentialRewards}
                    />
                }
                hasAccount={accounts.length > 0}
                onClick={handleClick}
                data-testid={`@earn/dashboard/staking-opportunity/${networkSymbol}`}
            />

            {accountChoice.isChoosing && (
                <EarnSelectAccountModal
                    accounts={accounts}
                    getBalance={account => account.formattedBalance}
                    onSelect={accountChoice.choose}
                    onCancel={accountChoice.cancel}
                />
            )}
        </>
    );
};
