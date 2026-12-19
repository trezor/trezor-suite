import { HiddenPlaceholder } from '@suite/discreet-mode';
import { Translation } from '@suite/intl';
import { type TronResourceType } from '@suite-common/wallet-types';
import { Button, Card, Column, Divider, Icon, Modal, Row, Text } from '@trezor/components';
import { InfoIcon } from '@trezor/icons';
import { getTronAccountResources } from '@trezor/network-tron-suite-common';

import { TronResourceModalBreakdownRow } from './TronResourceModalBreakdownRow';
import { useStakingPositionDetail } from '../../useStakingPositionDetail';

type TronResourceModalProps = {
    resourceType: TronResourceType;
    onClose: () => void;
};

export const TronResourceModal = ({ resourceType, onClose }: TronResourceModalProps) => {
    const { account } = useStakingPositionDetail();
    const { energy, bandwidth } = getTronAccountResources(account);
    const { free, staked } = bandwidth;
    const isEnergy = resourceType === 'energy';

    const formatBandwidth = (key: 'total' | 'available') =>
        staked.total > 0 ? `${free[key]} + ${staked[key]}` : `${free[key]}`;

    const total = isEnergy ? `${energy.total}` : formatBandwidth('total');
    const available = isEnergy ? `${energy.available}` : formatBandwidth('available');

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
                        {!isEnergy && (
                            <>
                                <TronResourceModalBreakdownRow
                                    label="TR_EARN_TRON_RESOURCE_FREE"
                                    value={free.total}
                                    tooltip="TR_EARN_TRON_FREE_BANDWIDTH_TOOLTIP"
                                />
                                <TronResourceModalBreakdownRow
                                    label="TR_EARN_TRON_STAKED"
                                    value={staked.total}
                                />
                                <Divider margin={{}} />
                            </>
                        )}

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
