import '@suite-common/test-utils/globalOverrides';

import { screen } from '@testing-library/react';
import { type CryptoId } from 'invity-api';

import { maskedAmount } from '@suite-common/formatters/mocks';
import { mockNetworkIcon } from '@suite-common/networks/mocks';
import { createTestCompositionRoot } from '@suite-common/test-utils';
import { mockTradingInfoCatalog, mockTradingQueryClient } from '@suite-common/trading/mocks';
import { type FormStateTradingCryptoCurrency } from '@suite-common/wallet-types';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { renderWithProviders } from '#src/support/test-utils/hooksHelper';

import {
    TransactionReviewOutputAssets,
    type TransactionReviewOutputAssetsProps,
} from './TransactionReviewOutputAssets';
import {
    type MockSuiteState,
    mockInitialAppState,
} from '../../../../../../../mocks/mockInitialAppState';

const networkIcon = mockNetworkIcon();

const send: FormStateTradingCryptoCurrency = {
    cryptoId: 'bitcoin' as CryptoId,
    accountKey: undefined,
    symbol: asNetworkSymbol('btc'),
    amount: '0.025',
};

const cryptoReceive: FormStateTradingCryptoCurrency = {
    cryptoId: 'ethereum' as CryptoId,
    accountKey: undefined,
    symbol: asNetworkSymbol('eth'),
    amount: '0.5',
};

const renderAssets = (
    receive: TransactionReviewOutputAssetsProps['receive'],
    isDiscreet = false,
) => {
    const { services } = createTestCompositionRoot<void, MockSuiteState>({
        preloadedState: { ...mockInitialAppState, discreetMode: { isActive: isDiscreet } },
    });

    renderWithProviders(
        { ...services, networks: { networkIcon } },
        <TransactionReviewOutputAssets
            title="My assets"
            state="active"
            send={send}
            receive={receive}
        />,
        { queryClient: mockTradingQueryClient({ infoCatalog: mockTradingInfoCatalog() }) },
    );
};

describe('TransactionReviewOutputAssets', () => {
    it('formats the fiat receive leg with the trading fiat formatter', () => {
        renderAssets({ amount: '1000', fiatCurrency: 'USD' });

        expect(screen.getByTestId('@modal/assets/send/crypto')).toHaveTextContent('0.025 BTC');
        expect(screen.getByTestId('@modal/assets/receive/label')).toHaveTextContent(
            /^\+\s*1,000\.00 USD$/,
        );
        expect(screen.queryByTestId('@modal/assets/receive/crypto')).not.toBeInTheDocument();
    });

    it('renders a crypto receive leg without the fiat label', () => {
        renderAssets(cryptoReceive);

        expect(screen.getByTestId('@modal/assets/receive/crypto')).toHaveTextContent('0.5 ETH');
        expect(screen.queryByTestId('@modal/assets/receive/label')).not.toBeInTheDocument();
    });

    it('masks both swap amounts while preserving the tickers', () => {
        renderAssets(cryptoReceive, true);

        expect(screen.getByTestId('@modal/assets/send/crypto')).toHaveTextContent(
            new RegExp(`^-\\s*${maskedAmount.source} BTC$`, 'u'),
        );
        expect(screen.getByTestId('@modal/assets/receive/crypto')).toHaveTextContent(
            new RegExp(`^[+]\\s*${maskedAmount.source} ETH$`, 'u'),
        );
    });
});
