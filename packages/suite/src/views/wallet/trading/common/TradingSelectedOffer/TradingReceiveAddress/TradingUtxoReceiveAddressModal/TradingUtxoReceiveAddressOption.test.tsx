import { screen } from '@testing-library/react';

import { type AssetItemBalance } from '@suite/assets';
import { createTestCompositionRoot } from '@suite-common/test-utils';
import { type Account } from '@suite-common/wallet-types';
import { type Address } from '@trezor/blockchain-link-types';

import { renderWithProviders } from '#src/support/test-utils/hooksHelper';

import { TradingUtxoReceiveAddressOption } from './TradingUtxoReceiveAddressOption';
import {
    type MockSuiteState,
    mockInitialAppState,
} from '../../../../../../../../mocks/mockInitialAppState';
import { useTradingReceiveAddressValues } from '../useTradingReceiveAddressValues';

type AssetItemBalanceProps = Parameters<typeof AssetItemBalance>[0];

jest.mock('@suite/assets', () => ({
    ...jest.requireActual('@suite/assets'),
    AssetItemBalance: ({ balance }: AssetItemBalanceProps) => <span>{balance.cryptoAmount}</span>,
}));

jest.mock('../useTradingReceiveAddressValues', () => ({
    useTradingReceiveAddressValues: jest.fn(),
}));

jest.mock(
    '#src/views/wallet/trading/common/TradingSelectedOffer/TradingReceiveAddress/useReceiveAddressModalControls',
    () => ({
        useReceiveAddressModalControls: () => ({ open: jest.fn(), close: jest.fn() }),
    }),
);

const account = { symbol: 'btc' } as Account;

const mockAddress = (balance: string): Address => ({
    address: 'bc1qaddress',
    path: "m/84'/0'/0'/0/0",
    transfers: 2,
    balance,
    sent: '150000',
    received: '200000',
});

const renderOption = (address: Address) => {
    const { services } = createTestCompositionRoot<void, MockSuiteState>({
        preloadedState: mockInitialAppState,
    });

    return renderWithProviders(
        services,
        <TradingUtxoReceiveAddressOption account={account} address={address} />,
    );
};

describe('TradingUtxoReceiveAddressOption', () => {
    beforeEach(() => {
        jest.mocked(useTradingReceiveAddressValues).mockReturnValue({
            tradingReceiveAddress: { form: { setValue: jest.fn() } },
        } as unknown as ReturnType<typeof useTradingReceiveAddressValues>);
    });

    it('shows the current balance of the address instead of its total received amount', () => {
        renderOption(mockAddress('50000'));

        expect(screen.getByText('0.0005')).toBeInTheDocument();
        expect(screen.queryByText('0.002')).not.toBeInTheDocument();
    });

    it('shows no amount when the address has no balance left', () => {
        renderOption(mockAddress('0'));

        expect(screen.queryByText('0.002')).not.toBeInTheDocument();
        expect(screen.queryByText('0')).not.toBeInTheDocument();
    });
});
