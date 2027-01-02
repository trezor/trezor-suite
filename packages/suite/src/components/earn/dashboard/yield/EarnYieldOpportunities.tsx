import { useEffect } from 'react';

import { TrezorLink } from '@suite/external-links';
import { Translation } from '@suite/intl';
import { ContextMessage } from '@suite/message-system';
import { Context } from '@suite-common/message-system';
import {
    selectVisibleDeviceAccounts,
    selectYieldPositionsCount,
    selectYieldPromoListItems,
    useYieldOpportunities,
} from '@suite-common/wallet-core';
import { Column } from '@trezor/components';
import { HELP_CENTER_DEFI_YIELD } from '@trezor/urls';

import { DashboardSection } from '#src/components/dashboard/DashboardSection';
import { useSelector } from '#src/hooks/suite/useSelector';

import { EarnYieldClaimRewards } from './EarnYieldClaimRewards';
import { EarnYieldOpportunityList } from './EarnYieldOpportunityList';
import { useEarnYieldSectionAnchor } from './useEarnYieldSectionAnchor';
import { PoweredByBadge } from '../../providers/PoweredByBadge';
import { useMerklRewards } from '../../yield/claim/hooks/useMerklRewards';
import { selectEarnYieldOpportunities } from '../earnOpportunitySelectors';
import { type YieldDashboardReadyPayload } from '../useReportEarnDashboardReadyEvent';

type EarnYieldOpportunitiesProps = {
    onReady: (payload: YieldDashboardReadyPayload) => void;
};

export const EarnYieldOpportunities = ({ onReady }: EarnYieldOpportunitiesProps) => {
    const { yieldOpportunities, isLoading, isError, refetch } = useYieldOpportunities();

    const opportunities = useSelector(state =>
        selectEarnYieldOpportunities(state, yieldOpportunities),
    );
    const availableVaultCount = useSelector(
        state => selectYieldPromoListItems(state, yieldOpportunities).length,
    );
    const hasYieldPosition = useSelector(
        state => selectYieldPositionsCount(state, yieldOpportunities) > 0,
    );
    const visibleAccounts = useSelector(selectVisibleDeviceAccounts);

    const { merklRewardsQuery, missingRateTickersQuery, isRewardsReady } =
        useMerklRewards(visibleAccounts);
    const hasClaimBanner = merklRewardsQuery.data.accountsRewards.length > 0;

    const { anchorRef } = useEarnYieldSectionAnchor({ opportunities, isLoading, isError });

    const isReadyToReport =
        !isLoading && !isError && isRewardsReady && !missingRateTickersQuery.isLoading;

    useEffect(() => {
        if (!isReadyToReport) return;

        onReady({ hasClaimBanner, hasYieldPosition, availableVaultCount });
    }, [onReady, isReadyToReport, hasClaimBanner, hasYieldPosition, availableVaultCount]);

    return (
        <Column data-testid="@earn/dashboard" gap={16}>
            <ContextMessage context={Context.getEarnDashboard('yield')} />

            <DashboardSection
                heading={<Translation id="TR_EARN_DEFI_YIELD" />}
                subheading={
                    <>
                        <Translation id="TR_EARN_DEFI_YIELD_DASHBOARD_TEXT" />{' '}
                        <TrezorLink href={HELP_CENTER_DEFI_YIELD}>
                            <Translation id="TR_LEARN_MORE" />
                        </TrezorLink>
                    </>
                }
                actions={<PoweredByBadge provider="morpho" />}
                ref={anchorRef}
            >
                <Column gap={16}>
                    {(hasYieldPosition || hasClaimBanner) && (
                        <EarnYieldClaimRewards
                            rewards={merklRewardsQuery}
                            isFiatRateLoading={missingRateTickersQuery.isLoading}
                        />
                    )}

                    <EarnYieldOpportunityList
                        opportunities={opportunities}
                        vaults={yieldOpportunities}
                        isLoading={isLoading}
                        isError={isError}
                        onRetry={refetch}
                    />
                </Column>
            </DashboardSection>
        </Column>
    );
};
