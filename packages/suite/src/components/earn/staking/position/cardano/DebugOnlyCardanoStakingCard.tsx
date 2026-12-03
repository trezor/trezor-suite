import styled from 'styled-components';

import { DebugOnlyBadge, selectIsDebugModeActive } from '@suite/debug';
import { getStakingPositionDetails } from '@suite-common/earn-staking';
import { EVERSTAKE_POOL_NAMES } from '@suite-common/wallet-config';
import { Card, Column, Icon, InfoItem, Paragraph, Row } from '@trezor/components';
import { InfoIcon } from '@trezor/icons';

import { useSelector } from '#src/hooks/suite/useSelector';

import { useStakingPositionDetail } from '../useStakingPositionDetail';

const ParagraphWrapper = styled.div`
    white-space: pre-wrap;
    overflow-wrap: anywhere;
`;

export const DebugOnlyCardanoStakingCard = () => {
    const { account, descriptor, position } = useStakingPositionDetail();
    const isDebugModeActive = useSelector(selectIsDebugModeActive);

    if (!isDebugModeActive || account.networkType !== 'cardano') return null;

    const delegation = getStakingPositionDetails(position, 'cardano-delegation');
    const poolId = delegation?.poolId ?? null;
    const poolName = poolId === null ? undefined : EVERSTAKE_POOL_NAMES[poolId];

    return (
        <Card paddingType="small">
            <Column alignItems="flex-start" gap={20}>
                <Row columnGap={4}>
                    <Icon as={InfoIcon} intent="neutral" priority="secondary" />

                    <DebugOnlyBadge />
                </Row>

                <Column rowGap={8}>
                    <InfoItem
                        label="Provider"
                        direction="row"
                        labelWidth={90}
                        verticalAlignment="start"
                    >
                        <ParagraphWrapper>
                            <Paragraph typographyStyle="body-xs">{descriptor.providerId}</Paragraph>
                        </ParagraphWrapper>
                    </InfoItem>

                    <InfoItem
                        label="Pool ID"
                        direction="row"
                        labelWidth={90}
                        verticalAlignment="start"
                    >
                        <ParagraphWrapper>
                            <Paragraph typographyStyle="body-xs">{poolId}</Paragraph>
                        </ParagraphWrapper>
                    </InfoItem>

                    {poolName && (
                        <InfoItem
                            label="Pool name"
                            direction="row"
                            labelWidth={90}
                            verticalAlignment="start"
                        >
                            <ParagraphWrapper>
                                <Paragraph typographyStyle="body-xs">{poolName}</Paragraph>
                            </ParagraphWrapper>
                        </InfoItem>
                    )}

                    <InfoItem
                        label="Stake address"
                        direction="row"
                        labelWidth={90}
                        verticalAlignment="start"
                    >
                        <ParagraphWrapper>
                            <Paragraph typographyStyle="body-xs">
                                {account.misc?.staking.address}
                            </Paragraph>
                        </ParagraphWrapper>
                    </InfoItem>

                    <InfoItem
                        label="DRep"
                        direction="row"
                        labelWidth={90}
                        verticalAlignment="start"
                    >
                        <ParagraphWrapper>
                            <Paragraph typographyStyle="body-xs">{delegation?.drep?.id}</Paragraph>
                        </ParagraphWrapper>
                    </InfoItem>
                </Column>
            </Column>
        </Card>
    );
};
