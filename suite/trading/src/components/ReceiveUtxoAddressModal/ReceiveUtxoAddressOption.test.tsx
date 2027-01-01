import { type ReactNode } from 'react';

import { type AssetItemBalance } from '@suite/assets';
import { render, screen } from '@suite-common/test-utils';
import { mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { type Address } from '@trezor/blockchain-link-types';
import { mock } from '@trezor/dependency-injection';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { ReceiveUtxoAddressOption } from './ReceiveUtxoAddressOption';

type AssetItemBalanceProps = Parameters<typeof AssetItemBalance>[0];

type ReceiveUtxoAddressOptionProps = Parameters<typeof ReceiveUtxoAddressOption>[0];

type MockContainerProps = {
    children: ReactNode;
};

type MockAddressProps = {
    value: string;
};

jest.mock('react-redux', () => ({
    ...jest.requireActual('react-redux'),
    useSelector: (selector: (state: object) => unknown) => selector({}),
}));

jest.mock('@suite-common/wallet-core', () => ({
    selectFiatFromCryptoValue: () => null,
}));

jest.mock('@suite/address', () => ({
    Address: ({ value }: MockAddressProps) => value,
}));

jest.mock('@suite/assets', () => ({
    AssetItemBalance: ({ balance }: AssetItemBalanceProps) => <span>{balance.cryptoAmount}</span>,
}));

jest.mock('@trezor/components', () => {
    const Container = ({ children }: MockContainerProps) => <div>{children}</div>;

    return {
        CardList: { Item: Container },
        Column: Container,
        Row: Container,
        Text: Container,
    };
});

const account = mockWalletAccount({ symbol: asNetworkSymbol('btc') });

const mockAddress = (balance: string): Address => ({
    address: 'bc1qaddress',
    path: "m/84'/0'/0'/0/0",
    transfers: 2,
    balance,
    sent: '150000',
    received: '200000',
});

const renderOption = (address: Address, label?: string) =>
    render(
        <ReceiveUtxoAddressOption
            account={account}
            address={address}
            label={label}
            onSelect={mock<ReceiveUtxoAddressOptionProps['onSelect']>()}
        />,
    );

describe('ReceiveUtxoAddressOption', () => {
    it('shows the current balance of the address instead of its total received amount', () => {
        renderOption(mockAddress('50000'));

        expect(screen.queryByText('0.0005')).not.toBeNull();
        expect(screen.queryByText('0.002')).toBeNull();
    });

    it('shows no amount when the address has no balance left', () => {
        renderOption(mockAddress('0'));

        expect(screen.queryByText('0.002')).toBeNull();
        expect(screen.queryByText('0')).toBeNull();
    });

    it('shows the label of a labeled address instead of the address', () => {
        renderOption(mockAddress('0'), 'Savings');

        expect(screen.queryByText('Savings')).not.toBeNull();
        expect(screen.queryByText('bc1qaddress')).toBeNull();
    });

    it('shows the address when it has no label', () => {
        renderOption(mockAddress('0'));

        expect(screen.queryByText('bc1qaddress')).not.toBeNull();
    });
});
