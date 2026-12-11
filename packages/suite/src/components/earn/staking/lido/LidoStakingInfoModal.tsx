import { AssetSymbol } from '@suite/assets';
import { Translation } from '@suite/intl';
import { type Account } from '@suite-common/wallet-types';
import { Column, Divider, Paragraph, StepList } from '@trezor/components';
import { LightningIcon, LockSimpleOpenIcon, TrendUpIcon } from '@trezor/icons';

import { useFormatApy } from '#src/hooks/earn/useFormatApy';

import { useLidoStaking } from './useLidoStaking';
import { EarnInANutshellHighlights } from '../../modals/EarnInANutshell/components/EarnInANutshellHighlights';
import { EarnInANutshellModalLayout } from '../../modals/EarnInANutshell/components/EarnInANutshellModalLayout';
import { EarnInANutshellProcesses } from '../../modals/EarnInANutshell/components/EarnInANutshellProcesses';
import { EarnInfoRow } from '../../modals/EarnInANutshell/components/EarnInfoRow';

type LidoStakingInfoModalProps = {
    account: Account;
    onClose: () => void;
    onContinue?: () => void;
};

export const LidoStakingInfoModal = ({
    account,
    onClose,
    onContinue,
}: LidoStakingInfoModalProps) => {
    const { rate, withdrawalDays } = useLidoStaking(account);
    const formatApy = useFormatApy();
    const networkFee = { text: <Translation id="TR_TRADING_NETWORK_FEE" />, isBadge: true };

    return (
        <EarnInANutshellModalLayout
            heading={<Translation id="TR_EARN_LIDO_STAKING_IN_A_NUTSHELL" />}
            onCancel={onClose}
            actionType={onContinue ? 'continue' : 'close'}
            hasCancelButton={!!onContinue}
            onAction={onContinue ?? onClose}
        >
            <EarnInANutshellHighlights
                items={[
                    {
                        icon: LightningIcon,
                        content: <Translation id="TR_EARN_LIDO_NUTSHELL_STAKE" />,
                    },
                    {
                        icon: TrendUpIcon,
                        content: (
                            <>
                                <Translation id="TR_EARN_LIDO_NUTSHELL_REWARDS" />{' '}
                                {rate !== null && (
                                    <Translation
                                        id="TR_EARN_APY_APPROX"
                                        values={{ apyPercent: formatApy(rate) }}
                                    />
                                )}
                            </>
                        ),
                    },
                    {
                        icon: LockSimpleOpenIcon,
                        content: (
                            <>
                                <Translation id="TR_EARN_LIDO_NUTSHELL_EXIT" />{' '}
                                {withdrawalDays !== null && (
                                    <Translation
                                        id="TR_EARN_LIDO_WITHDRAWAL_TIME"
                                        values={{ days: Math.ceil(withdrawalDays) }}
                                    />
                                )}
                            </>
                        ),
                    },
                ]}
            />
            <Divider margin={{ top: 24, bottom: 16 }} />
            <EarnInANutshellProcesses
                items={[
                    {
                        'data-testid': '@staking/lido-info/stake-process',
                        heading: <Translation id="TR_EARN_STAKING_PROCESS" />,
                        badge: <Translation id="TR_TX_FEE_COUNT" values={{ count: 1 }} />,
                        content: (
                            <StepList bulletGap={12} gap={16} bulletSize="small" titleGap={4}>
                                <EarnInfoRow
                                    heading={<Translation id="TR_EARN_SIGN_STAKING_TRANSACTION" />}
                                    subheading={
                                        <Translation id="TR_EARN_LIDO_NUTSHELL_SIGN_STAKE" />
                                    }
                                    content={networkFee}
                                />
                                <EarnInfoRow
                                    heading={
                                        <Translation
                                            id="TR_EARN_RECEIVE_IN_ACCOUNT"
                                            values={{ networkDisplaySymbol: 'wstETH' }}
                                        />
                                    }
                                />
                            </StepList>
                        ),
                    },
                    {
                        'data-testid': '@staking/lido-info/unstake-process',
                        heading: <Translation id="TR_EARN_UNSTAKING_PROCESS" />,
                        badge: <Translation id="TR_TX_FEE_COUNT" values={{ count: 2 }} />,
                        content: (
                            <Column gap={12}>
                                <StepList bulletGap={12} gap={16} bulletSize="small" titleGap={4}>
                                    <EarnInfoRow
                                        heading={
                                            <Translation id="TR_EARN_LIDO_UNSTAKE_APPROVE_STEP" />
                                        }
                                        subheading={
                                            <Translation id="TR_EARN_LIDO_NUTSHELL_APPROVAL" />
                                        }
                                    />
                                    <EarnInfoRow
                                        heading={
                                            <Translation id="TR_EARN_LIDO_UNSTAKE_REQUEST_SUBMIT" />
                                        }
                                        subheading={
                                            <Translation id="TR_EARN_LIDO_NUTSHELL_REQUEST" />
                                        }
                                        content={networkFee}
                                    />
                                    <EarnInfoRow
                                        heading={
                                            <Translation
                                                id="TR_EARN_LIDO_CLAIM_TITLE"
                                                values={{
                                                    displaySymbol: (
                                                        <AssetSymbol
                                                            networkSymbol={account.symbol}
                                                        />
                                                    ),
                                                }}
                                            />
                                        }
                                        subheading={
                                            <Translation id="TR_EARN_LIDO_NUTSHELL_CLAIM" />
                                        }
                                        content={networkFee}
                                    />
                                </StepList>
                                <Paragraph
                                    intent="neutral"
                                    priority="secondary"
                                    typographyStyle="body-sm"
                                >
                                    <Translation id="TR_EARN_LIDO_NUTSHELL_SWAP" />
                                </Paragraph>
                            </Column>
                        ),
                    },
                ]}
            />
        </EarnInANutshellModalLayout>
    );
};
