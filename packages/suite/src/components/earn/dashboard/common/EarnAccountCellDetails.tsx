import { type ReactNode } from 'react';

import { AccountLabel } from '@suite/account';
import { getNetwork } from '@suite-common/wallet-config';
import { type Account } from '@suite-common/wallet-types';
import { Text } from '@trezor/components';
import { type NetworkSymbol } from '@trezor/network-module-types';

import { FormattedCryptoAmount } from '#src/components/suite/FormattedCryptoAmount';

import { type EarnTokenBalance } from './types';

type EarnAccountCellDetailsProps = {
    account?: Account;
    networkSymbol: NetworkSymbol;
    tokenBalance?: EarnTokenBalance;
    subtitle?: ReactNode;
};

export const EarnAccountCellDetails = ({
    account,
    networkSymbol,
    tokenBalance,
    subtitle,
}: EarnAccountCellDetailsProps) => {
    if (!account) {
        return (
            <>
                <Text
                    typographyStyle="body-sm-strong"
                    intent="neutral"
                    priority="primary"
                    ellipsisLineCount={1}
                    maxWidth="100%"
                >
                    {getNetwork(networkSymbol).name}
                </Text>

                {subtitle && (
                    <Text typographyStyle="body-sm" intent="neutral" priority="secondary">
                        {subtitle}
                    </Text>
                )}
            </>
        );
    }

    return (
        <>
            <AccountLabel
                account={account}
                showAccountTypeBadge
                accountTypeBadgeSize="small"
                intent="neutral"
                priority="primary"
                typographyStyle="body-sm-strong"
                data-testid="@earn/dashboard/account-label"
            />

            {subtitle ? (
                <Text
                    data-testid="@earn/dashboard/subtitle"
                    typographyStyle="body-sm"
                    intent="neutral"
                    priority="secondary"
                >
                    {subtitle}
                </Text>
            ) : (
                <Text typographyStyle="body-sm" intent="neutral" priority="secondary">
                    {tokenBalance ? (
                        <FormattedCryptoAmount
                            value={tokenBalance.value}
                            networkSymbol={tokenBalance.symbol}
                            contractAddress={tokenBalance.contractAddress}
                            tokenDecimals={tokenBalance.decimals}
                            isCompact
                        />
                    ) : (
                        <FormattedCryptoAmount
                            value={account.formattedBalance}
                            networkSymbol={networkSymbol}
                            isCompact
                        />
                    )}
                </Text>
            )}
        </>
    );
};
