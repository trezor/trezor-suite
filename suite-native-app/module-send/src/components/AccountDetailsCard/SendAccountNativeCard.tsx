import { useSelector } from 'react-redux';

import {
    type StakingRootState,
    selectIsStakingAccountActive,
    selectStakingAccountNotice,
} from '@suite-common/earn-staking';
import { type AccountsRootState, selectFormattedAccountType } from '@suite-common/wallet-core';
import { type Account } from '@suite-common/wallet-types';
import { isAccountFailed } from '@suite-common/wallet-utils';
import {
    AccountLabel,
    AccountListTokenBadge,
    AccountsListItemBase,
    type NativeAccountsRootState,
    StakingBadge,
    ZeroApyBadge,
    selectAccountHasAnyKnownTokens,
} from '@suite-native/accounts';
import { Badge } from '@suite-native/atoms';
import { CryptoToFiatAmountFormatter, ExactCryptoAmountFormatter } from '@suite-native/formatters';
import { Icon, TokenIcon } from '@suite-native/icons';

type SendAccountNativeCardProps = {
    account: Account;
};

export const SendAccountNativeCard = ({ account }: SendAccountNativeCardProps) => {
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

    const shouldShowNoRewardsBadge =
        notice?.kind === 'outdated-provider' || notice?.kind === 'no-stake-pool';
    const isFailed = isAccountFailed(account);

    return (
        <AccountsListItemBase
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
                </>
            }
            mainValue={
                isFailed ? (
                    <Icon name="warning" color="contentWarning" size="medium" />
                ) : (
                    <CryptoToFiatAmountFormatter
                        value={account.formattedBalance}
                        isBalance={true}
                        symbol={account.symbol}
                    />
                )
            }
            secondaryValue={
                isFailed ? undefined : (
                    <ExactCryptoAmountFormatter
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
