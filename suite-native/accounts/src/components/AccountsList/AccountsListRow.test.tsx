import { mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { renderWithStoreProvider } from '@suite-native/test-utils-store';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { AccountsListRow } from './AccountsListRow';

const mockAccount = mockWalletAccount({
    symbol: asNetworkSymbol('eth'),
    formattedBalance: '2.5',
});

jest.mock('@suite-native/icons', () => ({
    ...jest.requireActual('@suite-native/icons'),
    Icon: () => null,
    TokenIcon: () => null,
}));

jest.mock('../AccountLabel', () => ({
    AccountLabel: () => null,
}));

describe('AccountsListRow', () => {
    it('renders the account item for a known account key', async () => {
        const { getByText } = await renderWithStoreProvider(
            <AccountsListRow accountKey={mockAccount.key} onSelectAccount={jest.fn()} />,
            { preloadedState: { wallet: { accounts: [mockAccount] }, tokenDefinitions: {} } },
        );

        expect(getByText('2.50 ETH')).toBeOnTheScreen();
    });

    it('renders nothing when the account key is not in state', async () => {
        const { toJSON } = await renderWithStoreProvider(
            <AccountsListRow accountKey={mockAccount.key} onSelectAccount={jest.fn()} />,
            { preloadedState: { wallet: { accounts: [] }, tokenDefinitions: {} } },
        );

        expect(toJSON()).toBeNull();
    });
});
