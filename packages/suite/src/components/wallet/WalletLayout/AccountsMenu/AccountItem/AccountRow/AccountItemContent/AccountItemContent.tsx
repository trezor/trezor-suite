import { AccountLabel } from '@suite/account';
import { UNAVAILABLE_ASSET_VALUE } from '@suite/assets';
import { useTranslation } from '@suite/intl';
import { selectIsSuiteOnline } from '@suite/suite-lifecycle';
import { selectEvmAccountFiatBalance } from '@suite-common/assets';
import { selectIsDiscreteModeActive } from '@suite-common/discreet-mode';
import { selectIsStakingAccountActive } from '@suite-common/earn-staking';
import { selectEvmAccountMembers } from '@suite-common/wallet-core';
import { type Account, type BaseCurrencyAmount } from '@suite-common/wallet-types';
import { Column, Icon, Row, TOOLTIP_DELAY_NORMAL, Text, Tooltip } from '@trezor/components';
import { CoinsIcon, WarningIcon } from '@trezor/icons';

import { CoinBalance } from '#src/components/suite/CoinBalance';
import { DiscreetTranslation } from '#src/components/suite/DiscreetTranslation';
import { useSelector } from '#src/hooks/suite/useSelector';
import { selectIsAccountCustomBackendUnreachable } from '#src/selectors/suite/backendSelectors';
import { isAccountBalanceOnlyCoin } from '#src/utils/wallet/accountUtils';

import { AccountItemBadge } from './AccountItemBadge';
import { AccountItemBadges } from './AccountItemBadges';
import { AccountStakingBadge } from './AccountStakingBadge';
import { BalancePlaceholder, FiatBalancePlaceholder } from './BalancePlaceholder';
import { BaseCurrency } from './BaseCurrency';

type AccountItemContentProps = {
    customFiatValue?: BaseCurrencyAmount;
    account: Account;
    tokenCount: number;
    hasStaking: boolean;
    dataTestKey: string;
    isFiatLoading: boolean;
    isFocused: boolean;
};

export const AccountItemContent = ({
    customFiatValue,
    account,
    tokenCount,
    hasStaking,
    dataTestKey,
    isFiatLoading,
    isFocused,
}: AccountItemContentProps) => {
    const discreetMode = useSelector(selectIsDiscreteModeActive);
    const { translationString } = useTranslation();
    const isFailed = !!account.failed;
    const members = useSelector(state => selectEvmAccountMembers(state, account.key));
    const isEvm = members.length > 0;
    const evmBalance = useSelector(state =>
        isEvm ? selectEvmAccountFiatBalance(state, account.key) : undefined,
    );
    const stakingMember = useSelector(state =>
        members.find(member => selectIsStakingAccountActive(state, member.key)),
    );
    // offline, every backend fails and the custom one is not the problem
    const isCustomBackendUnreachable = useSelector(
        state =>
            selectIsSuiteOnline(state) &&
            (isEvm
                ? members.some(member => selectIsAccountCustomBackendUnreachable(state, member))
                : selectIsAccountCustomBackendUnreachable(state, account)),
    );
    const canShowBalance = account.backendType !== 'coinjoin' || account.status !== 'initial';
    const shouldShowBalancePlaceholder = !isFailed && !canShowBalance;
    const shouldShowFiatPlaceholder = !isFailed && (!canShowBalance || (isEvm && isFiatLoading));
    const shouldShowCryptoBalance =
        !isFailed &&
        !isEvm &&
        canShowBalance &&
        isAccountBalanceOnlyCoin({ shownTokenCount: tokenCount, hasStaking });

    return (
        <Row
            flex="1"
            minWidth={0}
            overflow={discreetMode ? 'visible' : 'hidden'}
            gap={8}
            justifyContent="space-between"
        >
            <Column flex="1" minWidth={0} gap={2} alignItems="flex-start">
                <Text
                    minWidth={0}
                    maxWidth="100%"
                    typographyStyle="body-sm"
                    ellipsisLineCount={1}
                    data-testid={`${dataTestKey}/label`}
                >
                    <AccountLabel
                        account={account}
                        showAccountTypeBadge={isEvm}
                        accountTypeBadgeSize="small"
                    />
                </Text>
                {evmBalance ? (
                    <Row gap={4} maxWidth="100%" flexWrap="wrap">
                        <AccountItemBadge icon={CoinsIcon}>
                            <DiscreetTranslation
                                id="TR_EVM_TOKEN_COUNT"
                                values={{ count: evmBalance.assetCount }}
                            />
                        </AccountItemBadge>
                        {stakingMember && (
                            <AccountStakingBadge account={stakingMember} isFocused={isFocused} />
                        )}
                    </Row>
                ) : (
                    <AccountItemBadges
                        account={account}
                        tokenCount={tokenCount}
                        hasStaking={hasStaking}
                        isFocused={isFocused}
                    />
                )}
            </Column>
            <Column gap={2} alignItems="flex-end" justifyContent="center" flex="none">
                {isFailed && (
                    <Icon
                        as={WarningIcon}
                        size={16}
                        intent="warning"
                        data-testid="@account-menu/account/error"
                    />
                )}
                {!isFailed && isCustomBackendUnreachable && (
                    <Tooltip
                        content={translationString('TR_CUSTOM_BACKEND_UNREACHABLE')}
                        delayShow={TOOLTIP_DELAY_NORMAL}
                    >
                        <div
                            role="img"
                            aria-label={translationString('TR_CUSTOM_BACKEND_UNREACHABLE')}
                        >
                            <Icon
                                as={WarningIcon}
                                size={16}
                                intent="warning"
                                data-testid="@account-menu/account/backend-error"
                            />
                        </div>
                    </Tooltip>
                )}
                {shouldShowFiatPlaceholder && (
                    <FiatBalancePlaceholder networkSymbol={account.symbol} />
                )}
                {!isFailed && !shouldShowFiatPlaceholder && (
                    <Text typographyStyle="body-sm" intent="neutral" priority="primary">
                        {evmBalance?.isApproximate && '≈ '}
                        {evmBalance?.fiatValue === null ? (
                            UNAVAILABLE_ASSET_VALUE
                        ) : (
                            <BaseCurrency
                                isLoading={isFiatLoading}
                                customFiatValue={evmBalance?.fiatValue ?? customFiatValue}
                                symbol={account.symbol}
                                formattedBalance={account.formattedBalance}
                            />
                        )}
                    </Text>
                )}
                {shouldShowCryptoBalance && (
                    <Text typographyStyle="body-sm" intent="neutral" priority="secondary">
                        <CoinBalance
                            data-testid="@wallet"
                            value={account.formattedBalance}
                            symbol={account.symbol}
                            showApproximation
                        />
                    </Text>
                )}
                {shouldShowBalancePlaceholder && <BalancePlaceholder />}
            </Column>
        </Row>
    );
};
