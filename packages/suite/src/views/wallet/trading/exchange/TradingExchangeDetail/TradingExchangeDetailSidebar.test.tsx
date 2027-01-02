import '@suite-common/test-utils/globalOverrides';

import { screen } from '@testing-library/react';
import type { CryptoId, ExchangeTrade } from 'invity-api';

import { createTestCompositionRoot } from '@suite-common/test-utils';

import { renderWithProviders } from '#src/support/test-utils/hooksHelper';

import { TradingExchangeDetailSidebar } from './TradingExchangeDetailSidebar';
import {
    type MockSuiteState,
    mockInitialAppState,
} from '../../../../../../mocks/mockInitialAppState';

type TradingDetailTradeInfoMockProps = { children: React.ReactNode };

type TradingExchangeMevProtectionInfoItemMockProps = { isMevProtectionEnabled: boolean };

jest.mock('#src/views/wallet/trading/common/TradingDetail/TradingDetailAssetRow', () => ({
    TradingDetailAssetRow: () => null,
}));
jest.mock('#src/views/wallet/trading/common/TradingDetail/TradingDetailTradeInfo', () => ({
    TradingDetailTradeInfo: ({ children }: TradingDetailTradeInfoMockProps) => children,
}));
jest.mock('#src/views/wallet/trading/common/TradingUtils/TradingUtilsProviderKyc', () => ({
    TradingUtilsProviderKyc: () => null,
}));
jest.mock(
    '#src/views/wallet/trading/common/TradingSelectedOffer/TradingInfo/TradingExchangeMevProtectionInfoItem',
    () => ({
        TradingExchangeMevProtectionInfoItem: ({
            isMevProtectionEnabled,
        }: TradingExchangeMevProtectionInfoItemMockProps) => (
            <div data-testid={`mev-${isMevProtectionEnabled ? 'enabled' : 'disabled'}`} />
        ),
    }),
);

const dexTrade = {
    orderId: 'order-id',
    isDex: true,
    send: 'ethereum' as CryptoId,
    receive: 'bitcoin' as CryptoId,
    sendStringAmount: '1',
    receiveStringAmount: '0.03',
} as ExchangeTrade;

const renderSidebar = (trade: ExchangeTrade, isMevProtected?: boolean) => {
    const { services } = createTestCompositionRoot<void, MockSuiteState>({
        preloadedState: {
            ...mockInitialAppState,
            wallet: {
                ...mockInitialAppState.wallet,
                settings: { ...mockInitialAppState.wallet.settings, mevProtection: false },
            },
        },
    });

    renderWithProviders(
        services,
        <TradingExchangeDetailSidebar
            trade={trade}
            isMevProtected={isMevProtected}
            date="2026-12-18T10:00:00.000Z"
        />,
    );
};

describe('TradingExchangeDetailSidebar', () => {
    it('shows enabled MEV protection of a trade pushed with it after the setting was turned off', () => {
        renderSidebar(dexTrade, true);

        expect(screen.getByTestId('mev-enabled')).toBeInTheDocument();
    });

    it('shows disabled MEV protection of a trade pushed without it', () => {
        renderSidebar(dexTrade, false);

        expect(screen.getByTestId('mev-disabled')).toBeInTheDocument();
    });

    it('does not show MEV protection of a trade saved without it', () => {
        renderSidebar(dexTrade);

        expect(screen.queryByTestId(/^mev-/)).not.toBeInTheDocument();
    });

    it('does not show MEV protection for an unsupported send network', () => {
        renderSidebar({ ...dexTrade, send: 'bitcoin' as CryptoId }, false);

        expect(screen.queryByTestId(/^mev-/)).not.toBeInTheDocument();
    });
});
