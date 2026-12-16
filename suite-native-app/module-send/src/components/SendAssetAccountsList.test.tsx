import { type TokenAddress } from '@suite-common/tokens';
import { renderWithBasicProvider } from '@suite-native/test-utils';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { SendAssetAccountsList } from './SendAssetAccountsList';

const mockAssetAccountsList = jest.fn();
const mockHeader = jest.fn();
const mockNetworkSymbol = asNetworkSymbol('eth');
const mockTokenContract = '0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48' as TokenAddress;

jest.mock('@suite-native/assets', () => ({
    AssetAccountsList: (props: object) => {
        mockAssetAccountsList(props);

        return null;
    },
}));

jest.mock('@suite-native/accounts', () => ({
    AccountsListEmptyPlaceholder: () => null,
    SearchableAccountsListHeader: (props: object) => {
        mockHeader(props);

        return null;
    },
}));

describe('SendAssetAccountsList', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    it('lists the accounts of the chosen asset in the send flow without a network filter', async () => {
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

        expect(mockHeader).toHaveBeenCalledWith(
            expect.not.objectContaining({ networkFilter: expect.anything() }),
        );
        expect(mockAssetAccountsList).toHaveBeenCalledWith(
            expect.objectContaining({
                networkSymbol: mockNetworkSymbol,
                contractAddress: mockTokenContract,
                onSelectAccount,
                isSendFlow: true,
            }),
        );
    });
});
