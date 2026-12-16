import styled from 'styled-components';

import { AccountLabel } from '@suite/account';
import { DebugOnlyBadge, selectIsDebugModeActive } from '@suite/debug';
import { HiddenPlaceholder } from '@suite/discreet-mode';
import { Translation } from '@suite/intl';
import {
    type YieldAccountRewards,
    type YieldAccountsRewards,
} from '@suite-common/earn-stablecoin-api';
import { getCompactAmount, useFormatters } from '@suite-common/formatters';
import { selectSupportedNetworkSymbols } from '@suite-common/networks';
import { toTokenSymbol } from '@suite-common/tokens';
import { selectBaseCurrency } from '@suite-common/wallet-core';
import {
    asAmountSubunit,
    compareAccountsByCoin,
    subunitsToUnits,
} from '@suite-common/wallet-utils';
import { CardList, Column, Icon, Modal, Row, Text, Tooltip } from '@trezor/components';
import { CaretRightIcon } from '@trezor/icons';
import { TokenIcon } from '@trezor/product-components';
import { typography } from '@trezor/theme';
import { BigNumber } from '@trezor/utils';

import { useSelector } from '#src/hooks/suite/useSelector';

import { EarnYieldClaimRewardAmount } from './EarnYieldClaimRewardAmount';
import { useReportYieldNavigation } from '../../yield/hooks/useReportYieldNavigation';

const getRewardTokenAmounts = ({ rewards }: YieldAccountRewards) => {
    const tokenAmounts = new Map<string, { amount: BigNumber; decimals: number; symbol: string }>();

    for (const reward of rewards) {
        const claimableAmount = new BigNumber(reward.claimable);

        if (claimableAmount.lte(0)) continue;

        const tokenKey = reward.token.address.toLowerCase();
        const previousTokenAmount = tokenAmounts.get(tokenKey);

        tokenAmounts.set(tokenKey, {
            amount: previousTokenAmount
                ? previousTokenAmount.amount.plus(claimableAmount)
                : claimableAmount,
            decimals: reward.token.decimals,
            symbol: reward.token.symbol,
        });
    }

    return [...tokenAmounts.values()].map(({ amount, decimals, symbol }) => {
        const value = subunitsToUnits({ value: asAmountSubunit(amount), decimals }).toFixed();

        return {
            value,
            symbol: toTokenSymbol(symbol),
            decimals,
            compact: getCompactAmount({
                value,
                maximumSignificantDigits: 4,
                minimumDisplayedValue: '0.0001',
            }),
        };
    });
};

const RewardAmountsText = styled.span`
    ${typography['body-xs']}
    display: block;
    max-width: 100%;
    color: ${({ theme }) => theme.contentSecondary};
    font-variant-numeric: tabular-nums;
    letter-spacing: 0;
    white-space: pre-line;
`;

type RewardTokenAmountsProps = {
    rewardTokenAmounts: ReturnType<typeof getRewardTokenAmounts>;
};

const RewardTokenAmounts = ({ rewardTokenAmounts }: RewardTokenAmountsProps) => {
    const hasRoundedAmount = rewardTokenAmounts.some(
        ({ value, compact }) => compact.value !== value,
    );

    return (
        <Tooltip
            as="span"
            display="inline-flex"
            isActive={hasRoundedAmount}
            content={
                <Column>
                    {rewardTokenAmounts.map(({ value, symbol, decimals }) => (
                        <HiddenPlaceholder key={`${value} ${symbol}`}>
                            <EarnYieldClaimRewardAmount
                                value={value}
                                symbol={symbol}
                                decimals={decimals}
                            />
                        </HiddenPlaceholder>
                    ))}
                </Column>
            }
        >
            <Column data-testid="@earn/claim-select-account/reward-amounts">
                {rewardTokenAmounts.map(({ value, compact, symbol, decimals }) => (
                    <RewardAmountsText key={`${value} ${symbol}`}>
                        <HiddenPlaceholder>
                            <EarnYieldClaimRewardAmount
                                {...compact}
                                symbol={symbol}
                                decimals={decimals}
                            />
                        </HiddenPlaceholder>
                    </RewardAmountsText>
                ))}
            </Column>
        </Tooltip>
    );
};

type EarnYieldClaimSelectAccountModalProps = {
    accountsRewards: YieldAccountsRewards;
    onSelect: (account: YieldAccountsRewards[number]) => void;
    onClose: () => void;
};

export const EarnYieldClaimSelectAccountModal = ({
    accountsRewards,
    onSelect,
    onClose,
}: EarnYieldClaimSelectAccountModalProps) => {
    const reportYieldNavigation = useReportYieldNavigation();
    const { BaseCurrencyAmountFormatter } = useFormatters();
    const isDebugModeActive = useSelector(selectIsDebugModeActive);
    const baseCurrency = useSelector(selectBaseCurrency);

    const supportedNetworks = useSelector(selectSupportedNetworkSymbols);
    const sortedAccountsRewards = [...accountsRewards].sort((a, b) =>
        compareAccountsByCoin(a.account, b.account, supportedNetworks),
    );

    const handleOnSelect = (account: YieldAccountsRewards[number]) => {
        reportYieldNavigation({
            action: 'continue',
            from: 'claim-select-account-modal',
            to: 'claim-form',
            networkSymbol: account.account.symbol,
        });

        onSelect(account);
    };

    const handleOnCancel = () => {
        reportYieldNavigation({
            action: 'cancel',
            from: 'claim-select-account-modal',
            to: 'claim-select-account-modal',
        });

        onClose();
    };

    return (
        <Modal
            heading={<Translation id="TR_EARN_YIELD_CLAIM_MODAL_TITLE" />}
            description={<Translation id="TR_EARN_YIELD_CLAIM_MODAL_SUBTITLE" />}
            onCancel={handleOnCancel}
            data-testid="@modal/earn-claim-select-account"
        >
            <CardList>
                {sortedAccountsRewards.map(accountRewards => {
                    const rewardTokenAmounts = getRewardTokenAmounts(accountRewards);

                    return (
                        <CardList.Item
                            key={accountRewards.account.key}
                            onClick={() => handleOnSelect(accountRewards)}
                            data-testid={`@earn/claim-select-account/account/${accountRewards.account.symbol}-${accountRewards.account.accountType}-${accountRewards.account.index}`}
                        >
                            <Row flex="1" overflow="hidden">
                                <TokenIcon
                                    networkSymbol={accountRewards.account.symbol}
                                    size={32}
                                />

                                <Column
                                    flex="1"
                                    overflow="hidden"
                                    gap={2}
                                    alignItems="flex-start"
                                    padding={{ left: 16 }}
                                >
                                    <AccountLabel
                                        account={accountRewards.account}
                                        showAccountTypeBadge
                                        accountTypeBadgeSize="small"
                                        typographyStyle="body-md-strong"
                                    />

                                    <RewardTokenAmounts rewardTokenAmounts={rewardTokenAmounts} />
                                </Column>
                            </Row>

                            <Row gap={8} alignItems="center" flex="none">
                                <Tooltip
                                    content={
                                        isDebugModeActive ? (
                                            <Column gap={8} alignItems="flex-start">
                                                <DebugOnlyBadge />

                                                <Text>
                                                    {accountRewards.totalClaimableFiatAmount.toFixed()}{' '}
                                                    {baseCurrency.toUpperCase()}
                                                </Text>
                                            </Column>
                                        ) : undefined
                                    }
                                >
                                    <HiddenPlaceholder>
                                        <Text
                                            typographyStyle="body-md-strong"
                                            isTabular
                                            data-testid="@earn/claim-select-account/fiat-amount"
                                        >
                                            {!accountRewards.isTotalClaimableFiatAmountComplete &&
                                                '≈ '}
                                            <BaseCurrencyAmountFormatter
                                                value={accountRewards.totalClaimableFiatAmount}
                                            />
                                        </Text>
                                    </HiddenPlaceholder>
                                </Tooltip>

                                <Icon
                                    as={CaretRightIcon}
                                    size={16}
                                    intent="neutral"
                                    priority="secondary"
                                />
                            </Row>
                        </CardList.Item>
                    );
                })}
            </CardList>
        </Modal>
    );
};
