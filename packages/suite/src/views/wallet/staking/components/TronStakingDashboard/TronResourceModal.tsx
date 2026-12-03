import { events, injectDesktopAnalytics } from '@suite/analytics';
import { HiddenPlaceholder } from '@suite/discreet-mode';
import { Translation } from '@suite/intl';
import { gotoThunk } from '@suite/router';
import {
    formatStakingAmount,
    selectStakingAccountPositionDetails,
    useStakingAccountPosition,
} from '@suite-common/earn-staking';
import { getResourceGain } from '@suite-common/wallet-core';
import { type Account, type TronResourceType } from '@suite-common/wallet-types';
import { getTronResources } from '@suite-common/wallet-utils';
import { Button, Card, Column, Divider, Icon, Modal, Row, Text, Tooltip } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { InfoIcon } from '@trezor/icons';
import { injectDispatch } from '@trezor/redux-utils';

import { useStakingOperationAccess } from '#src/hooks/earn/useStakingOperationAccess';
import { useTronFirmwareUpgradeModal } from '#src/hooks/earn/useTronFirmwareUpgradeModal';
import { useSelector } from '#src/hooks/suite/useSelector';

import {
    TronResourceBreakdownRow,
    type TronResourceBreakdownRowProps,
} from './TronResourceBreakdownRow';

interface TronResourceModalProps {
    account: Account;
    resourceType: TronResourceType;
    onClose: () => void;
}

export const TronResourceModal = ({ account, resourceType, onClose }: TronResourceModalProps) => {
    const { analytics, dispatch } = useServices(injectDesktopAnalytics, injectDispatch);
    // Resource meters are account data, not staking state.
    const resources = getTronResources(account);
    const isEnergy = resourceType === 'energy';

    const { productId } = useStakingAccountPosition(account.key);

    const stakingDetails = useSelector(state =>
        selectStakingAccountPositionDetails(state, account.key, 'tron-staking'),
    );

    const stake = useStakingOperationAccess(productId, 'stake');
    const { openFirmwareModal, isFirmwareModalOpen, firmwareModal } = useTronFirmwareUpgradeModal();

    const freeBandwidth = resources?.totalFreeBandwidth ?? 0;
    const stakedBandwidth = resources?.totalStakedBandwidth ?? 0;
    const availableFreeBandwidth = resources?.availableFreeBandwidth ?? 0;
    const availableStakedBandwidth = resources?.availableStakedBandwidth ?? 0;

    const totalEnergy = resources?.totalEnergy ?? 0;
    const availableEnergy = resources?.availableEnergy ?? 0;

    const delegatedTrx =
        stakingDetails === null
            ? '0'
            : formatStakingAmount({
                  amount: isEnergy
                      ? stakingDetails.delegated.energy
                      : stakingDetails.delegated.bandwidth,
                  networkSymbol: account.symbol,
              });

    const delegatedToOthers = Math.round(
        getResourceGain(delegatedTrx, resourceType, resources) ?? 0,
    );

    const rows: TronResourceBreakdownRowProps[] = isEnergy
        ? [
              { label: 'TR_EARN_TRON_RESOURCE_FROM_STAKING', value: totalEnergy },
              {
                  label: 'TR_EARN_TRON_RESOURCE_DELEGATED_TO_OTHERS',
                  value: delegatedToOthers,
                  isDeduction: true,
              },
          ]
        : [
              {
                  label: 'TR_EARN_TRON_RESOURCE_FREE',
                  value: freeBandwidth,
                  tooltip: 'TR_EARN_TRON_FREE_BANDWIDTH_TOOLTIP',
              },
              { label: 'TR_EARN_TRON_RESOURCE_FROM_STAKING', value: stakedBandwidth },
              {
                  label: 'TR_EARN_TRON_RESOURCE_DELEGATED_TO_OTHERS',
                  value: delegatedToOthers,
                  isDeduction: true,
              },
          ];

    const hasStakedBandwidth = stakedBandwidth > 0;
    const formatBandwidthValue = (free: number, staked: number) =>
        hasStakedBandwidth ? `${free} + ${staked}` : `${free}`;

    const total = isEnergy
        ? `${totalEnergy}`
        : formatBandwidthValue(freeBandwidth, stakedBandwidth);
    const available = isEnergy
        ? `${availableEnergy}`
        : formatBandwidthValue(availableFreeBandwidth, availableStakedBandwidth);

    const goToFreeze = () => {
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
        onClose();

        analytics.report({
            type: events.stakingStakeEvent.name,
            payload: {
                action: 'continue',
                step: 'staking-dashboard',
                networkSymbol: account.symbol,
            },
        });
    };

    return (
        <>
            {firmwareModal}

            {/* Every mounted modal handles Escape, so the dialog yields it to the prompt above. */}
            <Modal
                width={400}
                data-testid="@modal/tron-resource"
                heading={
                    <Translation
                        id={isEnergy ? 'TR_EARN_TRON_MY_ENERGY' : 'TR_EARN_TRON_MY_BANDWIDTH'}
                    />
                }
                onCancel={onClose}
                isBackdropCancelable={!isFirmwareModalOpen}
                bottomContent={
                    <Row gap={8}>
                        <Tooltip content={stake.message}>
                            <Button
                                intent="brand"
                                priority="primary"
                                onClick={goToFreeze}
                                isDisabled={stake.isDisabled}
                                data-testid="@modal/tron-resource/get-more-button"
                            >
                                <Translation id="TR_EARN_TRON_GET_MORE" />
                            </Button>
                        </Tooltip>

                        <Button
                            intent="neutral"
                            priority="secondary"
                            onClick={onClose}
                            data-testid="@modal/tron-resource/close-button"
                        >
                            <Translation id="TR_CLOSE" />
                        </Button>
                    </Row>
                }
            >
                <Column gap={12} alignItems="stretch">
                    <Card>
                        <Column gap={12} alignItems="stretch">
                            {rows.map(row => (
                                <TronResourceBreakdownRow key={row.label} {...row} />
                            ))}

                            <Divider margin={{}} />

                            <Column gap={4} alignItems="stretch">
                                <Row justifyContent="space-between">
                                    <Text typographyStyle="body-md-strong">
                                        <Translation
                                            id={
                                                isEnergy
                                                    ? 'TR_EARN_TRON_TOTAL_ENERGY'
                                                    : 'TR_EARN_TRON_TOTAL_BANDWIDTH'
                                            }
                                        />
                                    </Text>

                                    <Text
                                        typographyStyle="body-md-strong"
                                        data-testid="@modal/tron-resource/total"
                                    >
                                        <HiddenPlaceholder value={total} />
                                    </Text>
                                </Row>

                                <Row justifyContent="space-between">
                                    <Text
                                        typographyStyle="body-sm"
                                        intent="neutral"
                                        priority="secondary"
                                    >
                                        <Translation id="TR_EARN_TRON_AVAILABLE_NOW" />
                                    </Text>

                                    <Text
                                        typographyStyle="body-sm"
                                        intent="neutral"
                                        priority="secondary"
                                        data-testid="@modal/tron-resource/available"
                                    >
                                        <HiddenPlaceholder value={available} />
                                    </Text>
                                </Row>
                            </Column>
                        </Column>
                    </Card>

                    <Row gap={8} alignItems="center">
                        <Icon as={InfoIcon} size={20} intent="neutral" priority="secondary" />

                        <Text typographyStyle="body-md" intent="neutral" priority="secondary">
                            <Translation
                                id={
                                    isEnergy
                                        ? 'TR_EARN_TRON_ENERGY_BALANCE_NOTE'
                                        : 'TR_EARN_TRON_BANDWIDTH_BALANCE_NOTE'
                                }
                            />
                        </Text>
                    </Row>
                </Column>
            </Modal>
        </>
    );
};
