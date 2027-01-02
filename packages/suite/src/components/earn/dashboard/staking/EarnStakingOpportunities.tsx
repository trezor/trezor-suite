import { useEffect } from 'react';

import { Translation } from '@suite/intl';
import { ContextMessage } from '@suite/message-system';
import { EarnAnchor, useAnchor } from '@suite/router';
import { selectDeviceStakingPositionsCount } from '@suite-common/earn-staking';
import { Context } from '@suite-common/message-system';
import { CardList, Column } from '@trezor/components';
import { OutlineHighlight } from '@trezor/product-components';

import { DashboardSection } from '#src/components/dashboard/DashboardSection';
import { useSelector } from '#src/hooks/suite/useSelector';

import { EarnStakingOpportunityRow } from './EarnStakingOpportunityRow';
import { EarnProviderInfoBadge } from '../../providers/EarnProviderInfoBadge';
import { EarnOpportunitiesEmptyState } from '../common/EarnOpportunitiesEmptyState';
import { selectEarnStakingOpportunities } from '../earnOpportunitySelectors';
import { type StakingDashboardReadyPayload } from '../useReportEarnDashboardReadyEvent';

type EarnStakingOpportunitiesProps = {
    onReady: (payload: StakingDashboardReadyPayload) => void;
};

export const EarnStakingOpportunities = ({ onReady }: EarnStakingOpportunitiesProps) => {
    const { anchorRef, shouldHighlight } = useAnchor(EarnAnchor.Staking);

    const opportunities = useSelector(selectEarnStakingOpportunities);
    const hasStakingPosition = useSelector(state => selectDeviceStakingPositionsCount(state) > 0);
    const availableStakingCount = opportunities.length;

    useEffect(() => {
        onReady({ hasStakingPosition, availableStakingCount });
    }, [onReady, hasStakingPosition, availableStakingCount]);

    return (
        <Column gap={16}>
            <ContextMessage context={Context.getEarnDashboard('staking')} />

            <OutlineHighlight shouldHighlight={shouldHighlight}>
                <DashboardSection
                    heading={<Translation id="TR_EARN_STAKING" />}
                    subheading={<Translation id="TR_EARN_STAKING_DASHBOARD_TEXT" />}
                    actions={
                        <EarnProviderInfoBadge messageId="TR_EARN_STAKING_OPERATED_BY_PROVIDERS" />
                    }
                    ref={anchorRef}
                >
                    {opportunities.length === 0 ? (
                        <EarnOpportunitiesEmptyState />
                    ) : (
                        <CardList>
                            {opportunities.map(descriptor => (
                                <EarnStakingOpportunityRow
                                    key={descriptor.id}
                                    descriptor={descriptor}
                                />
                            ))}
                        </CardList>
                    )}
                </DashboardSection>
            </OutlineHighlight>
        </Column>
    );
};
