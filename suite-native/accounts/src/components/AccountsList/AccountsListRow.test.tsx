import { Text } from 'react-native';

import { mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { renderWithStoreProvider } from '@suite-native/test-utils-store';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { AccountsListRow } from './AccountsListRow';

const mockAccount = mockWalletAccount({ symbol: asNetworkSymbol('eth') });

describe('AccountsListRow', () => {
    it('renders the custom row returned by renderAccountItem', async () => {
        const { getByText } = await renderWithStoreProvider(
            <AccountsListRow
                accountKey={mockAccount.key}
                isFirst
                isLast
                hasBottomSpacing={false}
                renderAccountItem={account => <Text>{account.key}</Text>}
            />,
            { preloadedState: { wallet: { accounts: [mockAccount] } } },
        );

        expect(getByText(mockAccount.key)).toBeOnTheScreen();
    });
});
