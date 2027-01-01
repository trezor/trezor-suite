import { Translation } from '@suite/intl';
import { Banner, Button, Card, Grid, Icon, Row, Skeleton, Text } from '@trezor/components';
import { InfoIcon } from '@trezor/icons';

import { DashboardSection } from '#src/components/dashboard/DashboardSection';
import { useLayoutSize } from '#src/hooks/suite/useLayoutSize';

import { EarnAssetTile } from './EarnAssetTile';
import { useEarnDashboardAssets } from './useEarnDashboardAssets';

const LOADING_TILES = 2;

export const EarnAssetsSection = () => {
    const { isBelowLaptop, isBelowTablet } = useLayoutSize();
    const { assets, isYieldLoading, isYieldError, refetchYield } = useEarnDashboardAssets();
    const wideColumns = isBelowLaptop ? 2 : 3;

    return (
        <DashboardSection
            heading={<Translation id="TR_EARN_OPPORTUNITIES" />}
            data-testid="@earn/assets"
        >
            {isYieldError && (
                <Banner
                    icon
                    intent="warning"
                    margin={{ bottom: 16 }}
                    description={<Translation id="TR_EARN_NOT_AVAILABLE" />}
                    rightContent={
                        <Button size="small" intent="warning" onClick={refetchYield}>
                            <Translation id="TR_RETRY" />
                        </Button>
                    }
                />
            )}

            <Grid columns={isBelowTablet ? 1 : wideColumns} gap={16} forceEqualColumns>
                {assets.map(asset => (
                    <EarnAssetTile key={asset.key} asset={asset} />
                ))}
                {isYieldLoading &&
                    Array.from({ length: LOADING_TILES }, (_, index) => (
                        <Card key={index}>
                            <Skeleton width="100%" height={112} animate />
                        </Card>
                    ))}
            </Grid>

            <Row gap={8} margin={{ top: 16 }}>
                <Icon as={InfoIcon} size={16} intent="neutral" priority="secondary" />
                <Text typographyStyle="body-sm" intent="neutral" priority="secondary">
                    <Translation id="TR_EARN_OPERATED_BY_PROVIDERS" />
                </Text>
            </Row>
        </DashboardSection>
    );
};
