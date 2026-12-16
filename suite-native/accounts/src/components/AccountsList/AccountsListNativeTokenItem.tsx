import { type ReactNode } from 'react';

import { isNetworkWithTokens } from '@suite-common/wallet-config';
import { type Account } from '@suite-common/wallet-types';
import { isAccountFailed } from '@suite-common/wallet-utils';
import {
    CompactCryptoAmountFormatter,
    CryptoToFiatAmountFormatter,
    NetworkDisplaySymbolNameFormatter,
} from '@suite-native/formatters';
import { Icon, TokenIcon } from '@suite-native/icons';

import { AccountLabel } from '../AccountLabel';
import { AccountsListItemBase } from './AccountsListItemBase';

type AccountsListNativeTokenItemProps = {
    account: Account;
    onPress?: () => void;
    disabled?: boolean;
    hasBackground?: boolean;
    isFirst?: boolean;
    isLast?: boolean;
    showDivider?: boolean;
    badges?: ReactNode;
};

export const AccountsListNativeTokenItem = ({
    account,
    onPress,
    disabled,
    hasBackground = false,
    isFirst = false,
    isLast = false,
    showDivider = false,
    badges,
}: AccountsListNativeTokenItemProps) => {
    const isFailed = isAccountFailed(account);
    const title = isNetworkWithTokens(account.symbol) ? (
        <NetworkDisplaySymbolNameFormatter value={account.symbol} />
    ) : (
        <AccountLabel account={account} />
    );

    return (
        <AccountsListItemBase
            hasBackground={hasBackground}
            isFirst={isFirst}
            isLast={isLast}
            showDivider={showDivider}
            onPress={onPress}
            disabled={disabled}
            icon={
                <TokenIcon
                    tokenSymbol={account.symbol}
                    networkSymbol={account.symbol}
                    showNetworkIcon
                />
            }
            title={title}
            badges={badges}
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
