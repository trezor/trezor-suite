import { HiddenPlaceholder } from '@suite/discreet-mode';
import { Translation } from '@suite/intl';
import { formatStakingAmount, getStakingPositionDetails } from '@suite-common/earn-staking';
import { type TronResourceType } from '@suite-common/wallet-types';
import { Button, Card, Column, Divider, Icon, Modal, Row, Text } from '@trezor/components';
import { InfoIcon } from '@trezor/icons';
import { getTronAccountResources, getTronResourceGain } from '@trezor/network-tron-suite-common';

import {
    TronResourceModalBreakdownRow,
    type TronResourceModalBreakdownRowProps,
} from './TronResourceModalBreakdownRow';
import { useStakingPositionDetail } from '../../useStakingPositionDetail';

type TronResourceModalProps = {
    resourceType: TronResourceType;
    onClose: () => void;
};

export const TronResourceModal = ({ resourceType, onClose }: TronResourceModalProps) => {
    const { account, position } = useStakingPositionDetail();

    const resources = getTronAccountResources(account);
    const isEnergy = resourceType === 'energy';

    const stakingDetails = getStakingPositionDetails(position, 'tron-staking');

    const freeBandwidth = resources.bandwidth.free.total;
    const stakedBandwidth = resources.bandwidth.staked.total;
    const availableFreeBandwidth = resources.bandwidth.free.available;
    const availableStakedBandwidth = resources.bandwidth.staked.available;

    const totalEnergy = resources.energy.total;
    const availableEnergy = resources.energy.available;

    const delegatedTrx =
        stakingDetails === null
            ? '0'
            : formatStakingAmount({
                  amount: isEnergy
                      ? stakingDetails.delegated.energy
                      : stakingDetails.delegated.bandwidth,
                  networkSymbol: account.symbol,
              });

    // The TRX delegated to others earns them the resource at the network's rate.
    const delegatedToOthers = Math.round(
        getTronResourceGain({ amountTrx: delegatedTrx, resource: resourceType, resources }) ?? 0,
    );

    const rows: TronResourceModalBreakdownRowProps[] = isEnergy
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

    return (
        <Modal
            width={400}
            data-testid="@modal/tron-resource"
            heading={
                <Translation
                    id={isEnergy ? 'TR_EARN_TRON_MY_ENERGY' : 'TR_EARN_TRON_MY_BANDWIDTH'}
                />
            }
            onCancel={onClose}
            bottomContent={
                <Button
                    intent="neutral"
                    priority="secondary"
                    onClick={onClose}
                    data-testid="@modal/tron-resource/close-button"
                >
                    <Translation id="TR_CLOSE" />
                </Button>
            }
        >
            <Column gap={12} alignItems="stretch">
                <Card>
                    <Column gap={12} alignItems="stretch">
                        {rows.map(row => (
                            <TronResourceModalBreakdownRow key={row.label} {...row} />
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
    );
};
