import { renderWithBasicProvider } from '@suite-native/test-utils';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { AccountsListWithFilter } from './AccountsListWithFilter';

const mockAccountsList = jest.fn();
const mockNetworkSymbol = asNetworkSymbol('eth');

jest.mock('@react-navigation/native', () => ({
    ...jest.requireActual('@react-navigation/native'),
    useNavigation: () => ({ getParent: () => undefined }),
}));

// Only the props reaching the list are under test; its own filtering has selector coverage.
jest.mock('./AccountsList/AccountsList', () => ({
    AccountsList: (props: object) => {
        mockAccountsList(props);

        return null;
    },
}));

jest.mock('./SearchableAccountsListHeader', () => ({
    SearchableAccountsListHeader: () => null,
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

    it('enables send filtering when networkFilterType is send', async () => {
        await renderWithBasicProvider(
            <AccountsListWithFilter
                title="Send"
                onSelectAccount={jest.fn()}
                networkFilterType="send"
            />,
        );

        expect(mockAccountsList).toHaveBeenCalledWith(
            expect.objectContaining({
                isSendFlow: true,
                networkFilter: [],
            }),
        );
    });

    it('passes the initial networks filter down to AccountsList', async () => {
        await renderWithBasicProvider(
            <AccountsListWithFilter
                title="Accounts"
                onSelectAccount={jest.fn()}
                networkFilterType="accounts"
                networksFilter={[mockNetworkSymbol]}
            />,
        );

        expect(mockAccountsList).toHaveBeenCalledWith(
            expect.objectContaining({
                isSendFlow: false,
                networkFilter: [mockNetworkSymbol],
            }),
        );
    });
});
