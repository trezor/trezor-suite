import { Translation } from '@suite/intl';
import { ContextMessage } from '@suite/message-system';
import { Context } from '@suite-common/message-system';
import { Button, Card, Column, Grid, H3, Paragraph, Tooltip } from '@trezor/components';
import { InfoIcon } from '@trezor/icons';

import { DashboardSection } from '#src/components/dashboard/DashboardSection';
import { useTronFirmwareUpgradeModal } from '#src/hooks/earn/useTronFirmwareUpgradeModal';
import { useLayoutSize } from '#src/hooks/suite/useLayoutSize';

import { EmptyStakingCardFeature } from './EmptyStakingCardFeature';
import { useEmptyStakingCardContent } from './useEmptyStakingCardContent';
import { useStakingPositionStake } from '../useStakingPositionStake';

export const EmptyStakingCard = () => {
    const { isBelowLaptop } = useLayoutSize();
    const { openFirmwareModal, firmwareModal } = useTronFirmwareUpgradeModal();

    const content = useEmptyStakingCardContent();

    const { isStakeDisabled, stakeTooltipContent, onStakeClick } = useStakingPositionStake({
        openFirmwareModal,
    });

    return (
        <DashboardSection data-testid="@wallet/staking/empty-card">
            {firmwareModal}

            <Card>
                <Column gap={40}>
                    <Column gap={8}>
                        <H3>{content.title}</H3>

                        <Paragraph intent="neutral" priority="secondary" maxWidth={700}>
                            {content.text}
                        </Paragraph>
                    </Column>

                    <Grid columns={isBelowLaptop ? 1 : 3} gap={24}>
                        {content.features.map(feature => (
                            <EmptyStakingCardFeature key={feature.id} feature={feature} />
                        ))}
                    </Grid>

                    <Tooltip content={stakeTooltipContent}>
                        <Button
                            onClick={onStakeClick}
                            isDisabled={isStakeDisabled}
                            iconLeft={isStakeDisabled ? InfoIcon : undefined}
                            data-testid="@wallet/staking/empty-card/start-staking-button"
                            size="large"
                        >
                            <Translation id="TR_EARN_STAKING_CARD_START_STAKING" />
                        </Button>
                    </Tooltip>
                </Column>
            </Card>

            <ContextMessage context={Context.getLegal('gateway')} />
        </DashboardSection>
    );
};
