import { useEffect } from 'react';

import { DiscoveryWarning } from '@suite/discovery';
import { useStakingActivationDays } from '@suite-common/earn';
import {
    selectIsStakingAccountActive,
    useNetworkStakingRate,
    useStakingAccountPosition,
    useStakingDaysUntil,
    useStakingPeriods,
} from '@suite-common/earn-staking';
import {
    fetchAllTransactionsForAccountThunk,
    selectHasRunningDiscovery,
} from '@suite-common/wallet-core';
import { type SelectedAccountLoaded } from '@suite-common/wallet-types';
import { isPositiveBalance } from '@suite-common/wallet-utils';
import { Column, Flex, Grid } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import { DashboardSection } from '#src/components/dashboard/DashboardSection';
import { InstantStakeBanner } from '#src/components/earn/staking/position/ethereum/InstantStakeBanner';
import { useAnnouncedInstantFill } from '#src/components/earn/staking/position/ethereum/useAnnouncedInstantFill';
import { useLayoutSize } from '#src/hooks/suite/useLayoutSize';
import { useSelector } from '#src/hooks/suite/useSelector';

import { StakingDashboard } from '../StakingDashboard/StakingDashboard';
import { ClaimCard } from '../StakingDashboard/components/ClaimCard';
import { EmptyStakingCard } from '../StakingDashboard/components/EmptyStakingCard/EmptyStakingCard';
import { PayoutCardNextRewards } from '../StakingDashboard/components/PayoutCardNextRewards';
import { RateCard } from '../StakingDashboard/components/RateCard';
import { StakingCard } from '../StakingDashboard/components/StakingCard';
import { Transactions } from '../StakingDashboard/components/Transactions';

interface EthStakingDashboardProps {
    selectedAccount: SelectedAccountLoaded;
}

export const EthStakingDashboard = ({ selectedAccount }: EthStakingDashboardProps) => {
    const { account } = selectedAccount;

    const accountKey = account.key;
    const { isBelowLaptop } = useLayoutSize();
    const isDiscoveryRunning = useSelector(selectHasRunningDiscovery);

    const { productId, position, totals } = useStakingAccountPosition(accountKey);
    const { rate, rateKind } = useNetworkStakingRate({ networkSymbol: account.symbol, accountKey });
    const { entryPeriodDays, exitPeriodDays } = useStakingPeriods(productId);

    // A deposit is dated from the queue at its stake time and an unlock by the position; without
    // one, the periods estimate.
    const daysUntilActivation = useStakingActivationDays(accountKey);
    const daysUntilUnlock = useStakingDaysUntil(position?.unlocks[0]?.availableAt ?? null);
    const daysToAddToPool = daysUntilActivation ?? entryPeriodDays;
    const daysToUnstake = daysUntilUnlock ?? exitPeriodDays;

    const { fill, dismiss } = useAnnouncedInstantFill(position);

    const { dispatch } = useServices(injectDispatch);

    useEffect(() => {
        if (accountKey) {
            dispatch(
                fetchAllTransactionsForAccountThunk({
                    accountKey,
                    noLoading: true,
                }),
            );
        }
    }, [accountKey, dispatch]);

    const canClaim = isPositiveBalance(totals.withdrawable);

    const isStakingActive = useSelector(state => selectIsStakingAccountActive(state, accountKey));

    return (
        <StakingDashboard
            selectedAccount={selectedAccount}
            dashboard={
                <Column gap={48}>
                    {isStakingActive ? (
                        <DashboardSection>
                            <Column gap={12}>
                                {isDiscoveryRunning && <DiscoveryWarning />}

                                {fill !== null && (
                                    <InstantStakeBanner
                                        fill={fill}
                                        networkSymbol={account.symbol}
                                        daysToAddToPool={daysToAddToPool}
                                        daysToUnstake={daysToUnstake}
                                        onClose={dismiss}
                                    />
                                )}

                                <Grid columns={isBelowLaptop || !canClaim ? 1 : 2} gap={12}>
                                    <ClaimCard account={account} />

                                    <Flex direction={canClaim ? 'column' : 'row'} gap={12}>
                                        <RateCard
                                            rateKind={rateKind}
                                            networkSymbol={account.symbol}
                                            rate={rate}
                                        />

                                        <PayoutCardNextRewards account={account} />
                                    </Flex>
                                </Grid>

                                <StakingCard
                                    account={account}
                                    daysToAddToPool={daysToAddToPool}
                                    daysToUnstake={daysToUnstake}
                                />
                            </Column>
                        </DashboardSection>
                    ) : (
                        <EmptyStakingCard account={account} />
                    )}

                    <Transactions account={account} />
                </Column>
            }
        />
    );
};
