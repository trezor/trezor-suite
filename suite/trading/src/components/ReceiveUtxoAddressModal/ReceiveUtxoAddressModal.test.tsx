import { type ReactNode } from 'react';

import { fireEvent, render, screen } from '@suite-common/test-utils';
import { type Account } from '@suite-common/wallet-types';
import { mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { type Address } from '@trezor/blockchain-link-types';
import { mock } from '@trezor/dependency-injection';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { type ReceiveUtxoAddressList } from './ReceiveUtxoAddressList';
import { ReceiveUtxoAddressModal } from './ReceiveUtxoAddressModal';
import { type useReceiveContext } from '../ReceiveContext/receiveContext';

type ReceiveUtxoAddressListProps = Parameters<typeof ReceiveUtxoAddressList>[0];

type ReceiveUtxoAddressModalProps = Parameters<typeof ReceiveUtxoAddressModal>[0];

type ReceiveContextValue = ReturnType<typeof useReceiveContext>;

type MockTranslationProps = {
    id: string;
};

type MockContainerProps = {
    children: ReactNode;
};

type MockAssetSearchProps = {
    search: string;
    setSearch: (search: string) => void;
};

jest.mock('react-redux', () => ({
    ...jest.requireActual('react-redux'),
    useSelector: (selector: (state: object) => unknown) => selector({}),
}));

jest.mock('@suite/address', () => ({
    selectAddressLabelsForAccount: () => ({ OLDEST_USED: 'Savings' }),
}));

jest.mock('@suite/intl', () => ({
    Translation: ({ id }: MockTranslationProps) => id,
    useTranslation: () => ({ translationString: (id: string) => id }),
}));

jest.mock('@suite/assets', () => ({
    AssetSearch: ({ search, setSearch }: MockAssetSearchProps) => (
        <input
            aria-label="search"
            value={search}
            onChange={event => setSearch(event.target.value)}
        />
    ),
}));

jest.mock('@trezor/components', () => ({
    Column: ({ children }: MockContainerProps) => <div>{children}</div>,
    Modal: ({ children }: MockContainerProps) => <div>{children}</div>,
}));

jest.mock('../ReceiveContext/receiveContext', () => ({
    useReceiveContext: () => ({
        open: mock<ReceiveContextValue['open']>(),
        close: mock<ReceiveContextValue['close']>(),
    }),
}));

jest.mock('../ReceiveEmptyState/ReceiveEmptyState', () => ({
    ReceiveEmptyState: () => 'Empty state',
}));

jest.mock('./ReceiveUtxoAddressList', () => ({
    ReceiveUtxoAddressList: ({ title, addresses }: ReceiveUtxoAddressListProps) => (
        <section>
            {title}
            <ul>
                {addresses.map(({ address }) => (
                    <li key={address}>{address}</li>
                ))}
            </ul>
        </section>
    ),
}));

const mockAddress = (address: string, path: string): Address => ({
    address,
    path,
    transfers: 1,
    balance: '0',
    sent: '0',
    received: '0',
});

const renderModal = (modalAccount: Account) =>
    render(
        <ReceiveUtxoAddressModal
            account={modalAccount}
            onSelectAddress={mock<ReceiveUtxoAddressModalProps['onSelectAddress']>()}
        />,
    );

const search = (value: string) => {
    fireEvent.change(screen.getByLabelText('search'), { target: { value } });
};

const getListedAddresses = () => screen.queryAllByRole('listitem').map(item => item.textContent);

const account = mockWalletAccount({
    symbol: asNetworkSymbol('btc'),
    addresses: {
        used: [
            mockAddress('OLDEST_USED', "m/84'/0'/0'/0/0"),
            mockAddress('NEWEST_USED', "m/84'/0'/0'/0/1"),
        ],
        unused: [mockAddress('FRESH', "m/84'/0'/0'/0/2")],
        change: [],
    },
});

describe('ReceiveUtxoAddressModal', () => {
    it('lists used addresses from the newest to the oldest', () => {
        renderModal(account);

        expect(getListedAddresses()).toEqual(['FRESH', 'NEWEST_USED', 'OLDEST_USED']);
    });

    it('filters addresses by label', () => {
        renderModal(account);

        search('savings');

        expect(getListedAddresses()).toEqual(['OLDEST_USED']);
    });

    it('filters addresses by path', () => {
        renderModal(account);

        search("0'/0/2");

        expect(getListedAddresses()).toEqual(['FRESH']);
    });

    it('shows the empty state when no address matches the search', () => {
        renderModal(account);

        search('no-such-address');

        expect(getListedAddresses()).toEqual([]);
        expect(screen.queryByText('Empty state')).not.toBeNull();
    });

    it('shows the empty state for an account without loaded addresses', () => {
        renderModal({ ...account, addresses: undefined });

        expect(screen.queryByText('Empty state')).not.toBeNull();
    });
});
