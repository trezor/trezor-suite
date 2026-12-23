import { useState } from 'react';

import styled from 'styled-components';

import { AccountLabel } from '@suite/account';
import { gotoThunk } from '@suite/router';
import { selectIsStakingAccountActive } from '@suite-common/earn-staking';
import { selectTokenDefinitions } from '@suite-common/token-definitions';
import { getAccountShownTokens, selectEvmAccountMembers } from '@suite-common/wallet-core';
import { type Account } from '@suite-common/wallet-types';
import { Column, Row, Text } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import { CoinBalance } from '#src/components/suite/CoinBalance';
import { AccountIcon } from '#src/components/wallet/AccountIcon';
import { AccountItemBadges } from '#src/components/wallet/WalletLayout/AccountsMenu/AccountItem/AccountRow/AccountItemContent/AccountItemBadges';
import { useSelector } from '#src/hooks/suite/useSelector';
import { isAccountBalanceOnlyCoin } from '#src/utils/wallet/accountUtils';

import { ManagedBalance } from './ManagedBalance';

const AccountButton = styled.button`
    flex: 1;
    min-width: 0;
    padding: 4px 0;
    background: none;
    border: 0;
    cursor: pointer;

    &:hover {
        color: ${({ theme }) => theme.contentBrand};
    }
`;

type ManagedAccountProps = { account: Account };

export const ManagedAccount = ({ account }: ManagedAccountProps) => {
    const { dispatch } = useServices(injectDispatch);
    const [isFocused, setIsFocused] = useState(false);
    const hasStaking = useSelector(state => selectIsStakingAccountActive(state, account.key));
    const definitions = useSelector(selectTokenDefinitions);
    const { symbol, accountType, index } = account;
    const members = useSelector(state => selectEvmAccountMembers(state, account.key));
    const tokenCount = (members.length ? members : [account]).reduce(
        (total, member) =>
            total + getAccountShownTokens(member, definitions[member.symbol]?.coin).length,
        0,
    );
    const showNativeBalance =
        members.length === 0 &&
        !account.failed &&
        !(account.backendType === 'coinjoin' && account.status === 'initial') &&
        isAccountBalanceOnlyCoin({ shownTokenCount: tokenCount, hasStaking });

    return (
        <AccountButton
            type="button"
            onFocus={event => setIsFocused(event.currentTarget.matches(':focus-visible'))}
            onBlur={() => setIsFocused(false)}
            onClick={() =>
                dispatch(
                    gotoThunk({
                        routeName: 'wallet-index',
                        params: { symbol, accountType, accountIndex: index },
                    }),
                )
            }
        >
            <Row gap={12}>
                <AccountIcon account={account} size={24} />
                <Column flex="1" minWidth={0} alignItems="flex-start" gap={4}>
                    <Text typographyStyle="body-md" ellipsisLineCount={1} maxWidth="100%">
                        <AccountLabel account={account} />
                    </Text>
                    <AccountItemBadges
                        account={account}
                        tokenCount={tokenCount}
                        hasStaking={hasStaking}
                        isFocused={isFocused}
                    />
                </Column>
                <Column alignItems="flex-end" gap={2}>
                    <ManagedBalance accountKeys={account.key} />
                    {showNativeBalance && (
                        <Text typographyStyle="body-sm" intent="neutral" priority="secondary">
                            <CoinBalance
                                value={account.formattedBalance}
                                symbol={symbol}
                                showApproximation
                            />
                        </Text>
                    )}
                </Column>
            </Row>
        </AccountButton>
    );
};
