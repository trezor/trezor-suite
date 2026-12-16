import { FormattedCryptoAmount } from '@suite/amount';
import { HiddenPlaceholder } from '@suite/discreet-mode';
import { Translation } from '@suite/intl';
import { formatStakingAmount, getStakingPositionDetails } from '@suite-common/earn-staking';
import { type TronResourceType } from '@suite-common/wallet-types';
import { isPositiveBalance } from '@suite-common/wallet-utils';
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
    const { account, position } = useStakingPositionDetail();
    const stakingDetails = getStakingPositionDetails(position, 'tron-staking');
    const delegatedAmount = stakingDetails?.delegated[resourceType];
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
                                    tooltip="TR_EARN_TRON_FREE_BANDWIDTH_TOOLTIP"
                                >
                                    <HiddenPlaceholder value={free.total} />
                                </TronResourceModalBreakdownRow>
                                <TronResourceModalBreakdownRow label="TR_EARN_TRON_RESOURCE_FROM_STAKING">
                                    <HiddenPlaceholder value={staked.total} />
                                </TronResourceModalBreakdownRow>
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

                {delegatedAmount !== undefined && isPositiveBalance(delegatedAmount) && (
                    <Card>
                        <TronResourceModalBreakdownRow label="TR_EARN_TRON_RESOURCE_DELEGATED_TO_OTHERS">
                            <FormattedCryptoAmount
                                data-testid="@modal/tron-resource/delegated"
                                value={formatStakingAmount({
                                    amount: delegatedAmount,
                                    networkSymbol: account.symbol,
                                })}
                                networkSymbol={account.symbol}
                            />
                        </TronResourceModalBreakdownRow>
                    </Card>
                )}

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
