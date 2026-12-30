import { Translation } from '@suite/intl';
import { Banner, Card, Grid, Skeleton, Text } from '@trezor/components';

import { DashboardSection } from '#src/components/dashboard/DashboardSection';
import { useLayoutSize } from '#src/hooks/suite/useLayoutSize';

import { EarnOpportunityCard } from './EarnOpportunityCard';
import { useRoutedEarnAsset } from './useRoutedEarnAsset';

export const EarnAssetOpportunities = () => {
    const { isBelowTablet } = useLayoutSize();
    const { asset, isLoading } = useRoutedEarnAsset();

    if (isLoading) {
        return (
            <Card>
                <Skeleton width="100%" height={160} animate />
            </Card>
        );
    }

    if (!asset) {
        return (
            <Banner
                icon
                intent="info"
                description={<Translation id="TR_EARN_ASSET_NO_OPPORTUNITY" />}
            />
        );
    }

    return (
        <DashboardSection
            heading={
                <Translation id="TR_EARN_ASSET_CHOOSE_HOW" values={{ symbol: asset.symbol }} />
            }
            data-testid="@earn/asset-opportunities"
        >
            <Grid columns={isBelowTablet ? 1 : 2} gap={16} forceEqualColumns>
                {asset.opportunities.map(opportunity => (
                    <EarnOpportunityCard
                        key={opportunity.id}
                        asset={asset}
                        opportunity={opportunity}
                    />
                ))}
            </Grid>
            <Text
                as="div"
                typographyStyle="body-sm"
                intent="neutral"
                priority="secondary"
                margin={{ top: 16 }}
            >
                <Translation id="TR_EARN_ASSET_RATES_VARIABLE" />
            </Text>
        </DashboardSection>
    );
};
