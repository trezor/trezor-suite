import { type TokenAddress } from '@suite-common/tokens';
import { type Account } from '@suite-common/wallet-types';
import { mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { type RenderAccountItem } from '@suite-native/accounts';
import { renderWithBasicProvider } from '@suite-native/test-utils';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { SendAssetAccountsList } from './SendAssetAccountsList';

const mockAccountsList = jest.fn();
const mockAssetAccountListItem = jest.fn();
const mockHeader = jest.fn();
const mockNetworkSymbol = asNetworkSymbol('eth');
const mockTokenContract = '0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48' as TokenAddress;
const mockAccount: Account = mockWalletAccount({ symbol: mockNetworkSymbol });

jest.mock('@suite-native/accounts', () => ({
    AccountsList: (props: { renderAccountItem?: RenderAccountItem }) => {
        mockAccountsList(props);

        return props.renderAccountItem ? props.renderAccountItem(mockAccount) : null;
    },
    AccountsListEmptyPlaceholder: () => null,
    AssetAccountListItem: (props: object) => {
        mockAssetAccountListItem(props);

        return null;
    },
    SearchableAccountsListHeader: (props: object) => {
        mockHeader(props);

        return null;
    },
}));

describe('SendAssetAccountsList', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    it('renders asset rows without staking for a native coin and hides the network filter', async () => {
        const onSelectAccount = jest.fn();

        await renderWithBasicProvider(
            <SendAssetAccountsList
                title="Send"
                networkSymbol={mockNetworkSymbol}
                onSelectAccount={onSelectAccount}
                closeAction={jest.fn()}
            />,
        );

        expect(mockHeader).toHaveBeenCalledWith(
            expect.not.objectContaining({ networkFilter: expect.anything() }),
        );
        expect(mockAccountsList).toHaveBeenCalledWith(
            expect.objectContaining({
                networkFilter: [mockNetworkSymbol],
                isSendFlow: true,
                tokenContract: undefined,
            }),
        );
        expect(mockAssetAccountListItem).toHaveBeenCalledWith({
            account: mockAccount,
            contractAddress: undefined,
            shouldExcludeStaking: true,
            onPress: onSelectAccount,
        });
    });

    it('passes the token contract to AccountsList and AssetAccountListItem', async () => {
        const onSelectAccount = jest.fn();

        await renderWithBasicProvider(
            <SendAssetAccountsList
                title="Send"
                networkSymbol={mockNetworkSymbol}
                tokenContract={mockTokenContract}
                onSelectAccount={onSelectAccount}
                closeAction={jest.fn()}
            />,
        );

        expect(mockAccountsList).toHaveBeenCalledWith(
            expect.objectContaining({
                networkFilter: [mockNetworkSymbol],
                isSendFlow: true,
                tokenContract: mockTokenContract,
            }),
        );
        expect(mockAssetAccountListItem).toHaveBeenCalledWith({
            account: mockAccount,
            contractAddress: mockTokenContract,
            shouldExcludeStaking: true,
            onPress: onSelectAccount,
        });
    });
});
