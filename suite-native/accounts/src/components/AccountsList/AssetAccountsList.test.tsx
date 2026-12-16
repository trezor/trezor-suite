import { type TokenAddress } from '@suite-common/tokens';
import { type Account } from '@suite-common/wallet-types';
import { mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { renderWithStoreProvider } from '@suite-native/test-utils-store';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { type RenderAccountItem } from './AccountsListRow';
import { AssetAccountsList } from './AssetAccountsList';

const mockAssetAccountListItem = jest.fn();
const mockSelectRows = jest.fn();
const mockNetworkSymbol = asNetworkSymbol('eth');
const mockTokenContract = '0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48' as TokenAddress;
const mockAccount: Account = mockWalletAccount({ symbol: mockNetworkSymbol });

// The row filtering has its own selector tests; here only the arguments it gets matter.
jest.mock('../../selectors', () => ({
    selectFilteredDeviceAccountListRows: (...args: unknown[]) => {
        mockSelectRows(...args);

        return [];
    },
}));

jest.mock('./AccountsListBase', () => ({
    AccountsListBase: ({ renderAccountItem }: { renderAccountItem: RenderAccountItem }) =>
        renderAccountItem(mockAccount),
}));

jest.mock('./AssetAccountListItem', () => ({
    AssetAccountListItem: (props: object) => {
        mockAssetAccountListItem(props);

        return null;
    },
}));

describe('AssetAccountsList', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    it('shows the whole asset balance outside the send flow', async () => {
        const onSelectAccount = jest.fn();

        await renderWithStoreProvider(
            <AssetAccountsList
                networkSymbol={mockNetworkSymbol}
                contractAddress={mockTokenContract}
                onSelectAccount={onSelectAccount}
            />,
        );

        expect(mockSelectRows).toHaveBeenCalledWith(
            expect.anything(),
            '',
            false,
            [mockNetworkSymbol],
            mockTokenContract,
        );
        expect(mockAssetAccountListItem).toHaveBeenCalledWith({
            account: mockAccount,
            contractAddress: mockTokenContract,
            shouldExcludeStaking: false,
            onPress: onSelectAccount,
        });
    });

    it('keeps sendable accounts and leaves staking out in the send flow', async () => {
        await renderWithStoreProvider(
            <AssetAccountsList
                networkSymbol={mockNetworkSymbol}
                onSelectAccount={jest.fn()}
                isSendFlow
            />,
        );

        expect(mockSelectRows).toHaveBeenCalledWith(
            expect.anything(),
            '',
            true,
            [mockNetworkSymbol],
            undefined,
        );
        expect(mockAssetAccountListItem).toHaveBeenCalledWith(
            expect.objectContaining({ contractAddress: undefined, shouldExcludeStaking: true }),
        );
    });
});
