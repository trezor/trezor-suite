import { renderWithBasicProvider } from '@suite-native/test-utils';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { AccountsListWithFilter } from './AccountsListWithFilter';

const mockAccountsList = jest.fn();
const mockHeader = jest.fn();
const mockNetworkSymbol = asNetworkSymbol('eth');

jest.mock('@react-navigation/native', () => ({
    ...jest.requireActual('@react-navigation/native'),
    useNavigation: () => ({ getParent: () => undefined }),
}));

// Only the props reaching the list and header are under test; filtering has selector coverage.
jest.mock('./AccountsList/AccountsList', () => ({
    AccountsList: (props: object) => {
        mockAccountsList(props);

        return null;
    },
}));

jest.mock('./SearchableAccountsListHeader', () => ({
    SearchableAccountsListHeader: (props: object) => {
        mockHeader(props);

        return null;
    },
}));

jest.mock('./AccountsListFooter', () => ({
    AccountsListFooter: () => null,
}));

jest.mock('./AccountsList/AccountsListEmptyPlaceholder', () => ({
    AccountsListEmptyPlaceholder: () => null,
}));

describe('AccountsListWithFilter', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    it('passes network filter and send flow flag to header and list', async () => {
        await renderWithBasicProvider(
            <AccountsListWithFilter
                title="Send"
                onSelectAccount={jest.fn()}
                networkFilterType="send"
                networksFilter={[mockNetworkSymbol]}
            />,
        );

        expect(mockHeader).toHaveBeenCalledWith(
            expect.objectContaining({
                networkFilter: expect.objectContaining({
                    type: 'send',
                    filteredNetworks: [mockNetworkSymbol],
                }),
            }),
        );
        expect(mockAccountsList).toHaveBeenCalledWith(
            expect.objectContaining({
                isSendFlow: true,
                networkFilter: [mockNetworkSymbol],
            }),
        );
    });

    it('defaults to an empty network filter', async () => {
        await renderWithBasicProvider(
            <AccountsListWithFilter
                title="Accounts"
                onSelectAccount={jest.fn()}
                networkFilterType="accounts"
            />,
        );

        expect(mockAccountsList).toHaveBeenCalledWith(
            expect.objectContaining({
                isSendFlow: false,
                networkFilter: [],
            }),
        );
    });
});
