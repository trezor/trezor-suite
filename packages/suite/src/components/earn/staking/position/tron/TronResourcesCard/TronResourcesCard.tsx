import { useState } from 'react';

import { Translation } from '@suite/intl';
import { type TronResourceType } from '@suite-common/wallet-types';
import { Button, Card, Column, Icon, Row, Text, Tooltip } from '@trezor/components';
import { LightningIcon } from '@trezor/icons';
import { getTronAccountResources } from '@trezor/network-tron-suite-common';

import { useTronFirmwareUpgradeModal } from '#src/hooks/earn/useTronFirmwareUpgradeModal';

import { TronResourceModal } from './TronResourceModal';
import { TronResourcesCardRow } from './TronResourcesCardRow';
import { useStakingPositionDetail } from '../../useStakingPositionDetail';
import { useStakingPositionStake } from '../../useStakingPositionStake';

export const TronResourcesCard = () => {
    const { account, descriptor, isRegionRestricted } = useStakingPositionDetail();

    const [openResource, setOpenResource] = useState<TronResourceType | null>(null);

    // More resources come from more frozen TRX, so the button stakes as the Stake button does.
    const { openFirmwareModal, firmwareModal } = useTronFirmwareUpgradeModal();
    const { isStakeDisabled, stakeTooltipContent, onStakeClick } = useStakingPositionStake({
        openFirmwareModal,
    });

    // The resources belong to the account, whether it stakes or not.
    const { bandwidth, energy } = getTronAccountResources(account);

    if (descriptor.networkType !== 'tron') {
        return null;
    }

    return (
        <>
            {firmwareModal}

            <Card
                paddingType="normal"
                data-testid="@earn/staking-position/tron-resources-card"
                header={
                    <Row gap={8} alignItems="center">
                        <Icon as={LightningIcon} size={20} />
                        <Text typographyStyle="body-md-strong">
                            <Translation id="TR_EARN_TRON_RESOURCES" />
                        </Text>
                    </Row>
                }
                footer={
                    <Tooltip content={stakeTooltipContent}>
                        <Button
                            intent="neutral"
                            priority="secondary"
                            onClick={onStakeClick}
                            isDisabled={isStakeDisabled}
                            data-testid="@earn/staking-position/tron-resources-card/get-more-button"
                        >
                            <Translation
                                id={
                                    isRegionRestricted
                                        ? 'TR_EARN_TRON_FREEZE'
                                        : 'TR_EARN_TRON_GET_MORE'
                                }
                            />
                        </Button>
                    </Tooltip>
                }
            >
                <Column gap={16} alignItems="stretch">
                    <TronResourcesCardRow
                        label="TR_TRON_BANDWIDTH"
                        tooltip="TR_TRON_BANDWIDTH_TOOLTIP"
                        available={bandwidth.free.available + bandwidth.staked.available}
                        total={bandwidth.free.total + bandwidth.staked.total}
                        onClick={() => setOpenResource('bandwidth')}
                        data-testid="@earn/staking-position/tron-resources-card/bandwidth"
                    />

                    <TronResourcesCardRow
                        label="TR_TRON_ENERGY"
                        tooltip="TR_TRON_ENERGY_TOOLTIP"
                        available={energy.available}
                        total={energy.total}
                        onClick={() => setOpenResource('energy')}
                        data-testid="@earn/staking-position/tron-resources-card/energy"
                    />
                </Column>
            </Card>

            {openResource && (
                <TronResourceModal
                    resourceType={openResource}
                    onClose={() => setOpenResource(null)}
                />
            )}
        </>
    );
};
