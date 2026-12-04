import { useState } from 'react';

import { events, injectDesktopAnalytics } from '@suite/analytics';
import { Translation } from '@suite/intl';
import { gotoThunk } from '@suite/router';
import { Button, Card, Column, Icon, Row, Text, Tooltip } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { LightningIcon } from '@trezor/icons';
import { type TronResource, getTronAccountResources } from '@trezor/network-tron-suite-common';
import { injectDispatch } from '@trezor/redux-utils';

import { useStakingOperationAccess } from '#src/hooks/earn/useStakingOperationAccess';
import { useTronFirmwareUpgradeModal } from '#src/hooks/earn/useTronFirmwareUpgradeModal';

import { TronResourceModal } from './TronResourceModal';
import { TronResourcesCardRow } from './TronResourcesCardRow';
import { useStakingPositionDetail } from '../../useStakingPositionDetail';

export const TronResourcesCard = () => {
    const { analytics, dispatch } = useServices(injectDesktopAnalytics, injectDispatch);

    const { account, descriptor } = useStakingPositionDetail();

    const [openResource, setOpenResource] = useState<TronResource | null>(null);

    const stake = useStakingOperationAccess(descriptor.id, 'stake');
    const { openFirmwareModal, firmwareModal } = useTronFirmwareUpgradeModal();

    // The resources belong to the account, whether it stakes or not.
    const { bandwidth, energy } = getTronAccountResources(account);

    const onGetMoreClick = () => {
        if (stake.isDisabled) return;

        if (stake.isFirmwareOutdated) {
            openFirmwareModal('TR_EARN_TRON_STAKE_TITLE');

            return;
        }

        dispatch(
            gotoThunk({
                routeName: 'earn-tron-stake',
                params: {
                    symbol: account.symbol,
                    accountIndex: account.index,
                    accountType: account.accountType,
                },
            }),
        );

        analytics.report({
            type: events.stakingStakeEvent.name,
            payload: {
                action: 'continue',
                step: 'staking-dashboard',
                networkSymbol: account.symbol,
            },
        });
    };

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
                    <Tooltip content={stake.message}>
                        <Button
                            intent="neutral"
                            priority="secondary"
                            onClick={onGetMoreClick}
                            isDisabled={stake.isDisabled}
                        >
                            <Translation id="TR_EARN_TRON_GET_MORE" />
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
