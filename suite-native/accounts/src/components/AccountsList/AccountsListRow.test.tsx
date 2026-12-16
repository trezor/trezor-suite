import { Text } from 'react-native';

import { mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { renderWithStoreProvider } from '@suite-native/test-utils-store';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { AccountsListRow } from './AccountsListRow';

const mockAccount = mockWalletAccount({
    symbol: asNetworkSymbol('eth'),
    formattedBalance: '1.5',
});

jest.mock('@suite-native/icons', () => ({
    Icon: () => null,
    TokenIcon: () => null,
}));

jest.mock('@suite-native/formatters', () => ({
    ...jest.requireActual('@suite-native/formatters'),
    CryptoToFiatAmountFormatter: () => null,
}));

jest.mock('../AccountLabel', () => ({
    AccountLabel: () => null,
}));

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

    it('falls back to AccountsListItem when renderAccountItem is omitted', async () => {
        const { getByText } = await renderWithStoreProvider(
            <AccountsListRow
                accountKey={mockAccount.key}
                isFirst
                isLast
                hasBottomSpacing={false}
                onSelectAccount={jest.fn()}
            />,
            { preloadedState: { wallet: { accounts: [mockAccount] }, tokenDefinitions: {} } },
        );

        expect(getByText('1.50 ETH')).toBeOnTheScreen();
    });
});
