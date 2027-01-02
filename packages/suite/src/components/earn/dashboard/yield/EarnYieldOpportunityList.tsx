import { Translation } from '@suite/intl';
import { type YieldDtoV2 } from '@suite-common/earn-stablecoin-api';
import { type YieldPromoListItem } from '@suite-common/wallet-core';
import { Banner, CardList, Row, Spinner } from '@trezor/components';

import { EarnYieldOpportunityRow } from './EarnYieldOpportunityRow';
import { EarnOpportunitiesEmptyState } from '../common/EarnOpportunitiesEmptyState';

type EarnYieldOpportunityListProps = {
    opportunities: readonly YieldPromoListItem[];
    vaults: readonly YieldDtoV2[];
    isLoading: boolean;
    isError: boolean;
    onRetry: () => void;
};

export const EarnYieldOpportunityList = ({
    opportunities,
    vaults,
    isLoading,
    isError,
    onRetry,
}: EarnYieldOpportunityListProps) => {
    if (isLoading) {
        return (
            <Row justifyContent="center" padding={{ vertical: 16 }}>
                <Spinner size={24} />
            </Row>
        );
    }

    if (isError) {
        return (
            <Banner
                icon
                intent="warning"
                title={<Translation id="TR_EARN_YIELD_LOAD_ERROR_TITLE" />}
                description={<Translation id="TR_EARN_YIELD_LOAD_ERROR_DESCRIPTION" />}
                rightContent={
                    <Banner.Button onClick={onRetry}>
                        <Translation id="TR_TRY_AGAIN" />
                    </Banner.Button>
                }
            />
        );
    }

    if (opportunities.length === 0) return <EarnOpportunitiesEmptyState />;

    const vaultsById = new Map(vaults.map(vault => [vault.id, vault]));

    return (
        <CardList>
            {opportunities.map(opportunity => {
                const vault = vaultsById.get(opportunity.yieldId);

                return (
                    vault && (
                        <EarnYieldOpportunityRow
                            key={opportunity.id}
                            opportunity={opportunity}
                            vault={vault}
                        />
                    )
                );
            })}
        </CardList>
    );
};
