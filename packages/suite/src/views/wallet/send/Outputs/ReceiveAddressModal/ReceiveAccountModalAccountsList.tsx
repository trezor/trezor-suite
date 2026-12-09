import { selectPickableAccounts } from '@suite/account';
import { type TrezorDevice } from '@suite-common/suite-types';
import { selectAccountsByDeviceStateAndNetworkSymbol } from '@suite-common/wallet-core';
import { type Account } from '@suite-common/wallet-types';
import { CardList, CollapsibleBox, Column, Text } from '@trezor/components';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { arrayPartition } from '@trezor/utils';

import { useSelector } from '#src/hooks/suite/useSelector';

import { ReceiveAccountItem } from './ReceiveAccountItem';

const EMPTY_ACCOUNTS: readonly Account[] = [];

interface ReceiveAccountModalAccountsListProps {
    wallet: TrezorDevice;
    symbol: NetworkSymbol;
    onAccountSelect: (account: Account) => void;
}

export const ReceiveAccountModalAccountsList = ({
    wallet,
    symbol,
    onAccountSelect,
}: ReceiveAccountModalAccountsListProps) => {
    const accounts = useSelector(state =>
        wallet.state
            ? selectPickableAccounts(
                  state,
                  selectAccountsByDeviceStateAndNetworkSymbol(state, wallet.state, symbol),
                  wallet.state.staticSessionId ?? null,
              )
            : EMPTY_ACCOUNTS,
    );

    if (accounts.length === 0) {
        return (
            <Column alignItems="center" gap={4} padding={{ vertical: 16 }}>
                <Text typographyStyle="body-md">Accounts not found</Text>
                <Text typographyStyle="body-sm" intent="neutral" priority="secondary">
                    No accounts have been found for this wallet.
                </Text>
            </Column>
        );
    }

    const [emptyAccounts, nonEmptyAccounts] = arrayPartition(
        [...accounts],
        account => account.balance === '0',
    );

    return (
        <Column gap={12}>
            <CardList>
                {nonEmptyAccounts.map(account => (
                    <ReceiveAccountItem
                        key={account.key}
                        account={account}
                        onAccountSelect={onAccountSelect}
                    />
                ))}
            </CardList>

            {emptyAccounts.length > 0 && (
                <CollapsibleBox heading="Zero-balance accounts">
                    <CardList>
                        {emptyAccounts.map(account => (
                            <ReceiveAccountItem
                                key={account.key}
                                account={account}
                                onAccountSelect={onAccountSelect}
                            />
                        ))}
                    </CardList>
                </CollapsibleBox>
            )}
        </Column>
    );
};
