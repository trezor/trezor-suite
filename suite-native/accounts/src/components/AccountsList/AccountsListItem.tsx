import React, { useCallback } from 'react';
import { useSelector } from 'react-redux';

import { selectAccountFiatBalance } from '@suite-common/assets';
import {
    type StakingRootState,
    selectAccountCryptoBalanceWithStaking,
    selectIsStakingAccountActive,
    selectStakingAccountNotice,
} from '@suite-common/earn-staking';
import { type AccountsRootState, selectFormattedAccountType } from '@suite-common/wallet-core';
import { type Account } from '@suite-common/wallet-types';
import { isAccountFailed } from '@suite-common/wallet-utils';
import { Badge } from '@suite-native/atoms';
import {
    BaseCurrencyAmountFormatter,
    CompactCryptoAmountFormatter,
    CryptoToFiatAmountFormatter,
} from '@suite-native/formatters';
import { Icon, TokenIcon } from '@suite-native/icons';

import { type NativeAccountsRootState, selectAccountHasAnyKnownTokens } from '../../selectors';
import { type OnSelectAccount } from '../../types';
import { AccountLabel } from '../AccountLabel';
import { AccountListTokenBadge } from './AccountListTokenBadge';
import { AccountsListItemBase } from './AccountsListItemBase';
import { StakingBadge } from './StakingBadge';
import { ZeroApyBadge } from './ZeroApyBadge';

type AccountListItemProps = {
    account: Account;
    onPress?: OnSelectAccount;
    disabled?: boolean;
    hasBackground?: boolean;
    isFirst?: boolean;
    isLast?: boolean;
    showDivider?: boolean;
    badges?: React.ReactNode;
    shouldAlwaysShowCryptoAmount?: boolean;
};

const AccountsListItemComponent = ({
    account,
    onPress,
    disabled,
    hasBackground = false,
    isFirst = false,
    isLast = false,
    showDivider = false,
    badges,
    shouldAlwaysShowCryptoAmount = false,
}: AccountListItemProps) => {
    const formattedAccountType = useSelector((state: AccountsRootState) =>
        selectFormattedAccountType(state, account.key),
    );
    const hasAnyKnownTokens = useSelector((state: NativeAccountsRootState) =>
        selectAccountHasAnyKnownTokens(state, account.key),
    );
    const isStakingActive = useSelector((state: StakingRootState) =>
        selectIsStakingAccountActive(state, account.key),
    );
    const notice = useSelector((state: StakingRootState) =>
        selectStakingAccountNotice(state, account.key),
    );
    const fiatBalance = useSelector((state: NativeAccountsRootState) =>
        selectAccountFiatBalance(state, account.key),
    );
    const cryptoBalanceWithStaking = useSelector((state: NativeAccountsRootState) =>
        selectAccountCryptoBalanceWithStaking(state, account.key),
    );

    const handleOnPress = useCallback(() => {
        onPress?.({ account, hasAnyKnownTokens });
    }, [account, hasAnyKnownTokens, onPress]);

    const shouldShowNoRewardsBadge =
        notice?.kind === 'outdated-provider' || notice?.kind === 'no-stake-pool';
    const fiatBalanceValue = hasAnyKnownTokens ? (
        <BaseCurrencyAmountFormatter
            numberOfLines={1}
            adjustsFontSizeToFit
            symbol={account.symbol}
            value={fiatBalance}
        />
    ) : (
        <CryptoToFiatAmountFormatter
            value={isStakingActive ? cryptoBalanceWithStaking : account.formattedBalance}
            isBalance={true}
            symbol={account.symbol}
        />
    );
    const isFailed = isAccountFailed(account);
    const isCryptoAmountHidden =
        !shouldAlwaysShowCryptoAmount && (hasAnyKnownTokens || isStakingActive);

    return (
        <AccountsListItemBase
            hasBackground={hasBackground}
            isFirst={isFirst}
            isLast={isLast}
            showDivider={showDivider}
            onPress={handleOnPress}
            disabled={disabled}
            icon={<TokenIcon tokenSymbol={account.symbol} networkSymbol={account.symbol} />}
            title={<AccountLabel account={account} />}
            badges={
                <>
                    {!!formattedAccountType && <Badge label={formattedAccountType} size="small" />}
                    {shouldShowNoRewardsBadge ? (
                        <ZeroApyBadge isInformational={notice?.kind === 'no-stake-pool'} />
                    ) : (
                        isStakingActive && (
                            <StakingBadge networkSymbol={account.symbol} accountKey={account.key} />
                        )
                    )}
                    {hasAnyKnownTokens && <AccountListTokenBadge accountKey={account.key} />}
                    {badges}
                </>
            }
            mainValue={
                isFailed ? (
                    <Icon name="warning" color="contentWarning" size="medium" />
                ) : (
                    fiatBalanceValue
                )
            }
            secondaryValue={
                isFailed || isCryptoAmountHidden ? undefined : (
                    <CompactCryptoAmountFormatter
                        testID="@accountList/item/native-balance"
                        value={account.formattedBalance}
                        symbol={account.symbol}
                        numberOfLines={1}
                        adjustsFontSizeToFit
                    />
                )
            }
        />
    );
};

export const AccountsListItem = React.memo(AccountsListItemComponent);

AccountsListItem.displayName = 'AccountsListItem';
