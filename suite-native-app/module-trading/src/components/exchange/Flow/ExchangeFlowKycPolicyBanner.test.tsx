import { mockNetworksServices } from '@suite-common/networks/mocks';
import { getTranslation } from '@suite-native/intl';
import { screen } from '@suite-native/test-utils-store';

import { ExchangeFlowKycPolicyBanner } from './ExchangeFlowKycPolicyBanner';
import {
    createTradingTestStore,
    renderWithTradingProvider,
} from '../../../test-utils/tradingTestUtils';

const KYC_REQUIRED_TEXT = getTranslation('moduleTrading.kyc.kycRequired');

const renderBanner = (exchange: string | undefined) =>
    renderWithTradingProvider(<ExchangeFlowKycPolicyBanner exchange={exchange} />, {
        services: {
            store: createTradingTestStore({ tradeType: 'exchange' }),
            networks: mockNetworksServices(),
        },
        tradeType: 'exchange',
    });

describe('ExchangeFlowKycPolicyBanner', () => {
    it('renders the KYC policy warning of a provider with a KYC policy', async () => {
        await renderBanner('cexdirect');

        expect(screen.getByText(KYC_REQUIRED_TEXT, { exact: false })).toBeOnTheScreen();
    });

    it('renders nothing for a provider without a KYC policy warning', async () => {
        await renderBanner('mercuryo');

        expect(screen.queryByText(KYC_REQUIRED_TEXT, { exact: false })).not.toBeOnTheScreen();
    });

    it('renders nothing without an exchange', async () => {
        await renderBanner(undefined);

        expect(screen.queryByText(KYC_REQUIRED_TEXT, { exact: false })).not.toBeOnTheScreen();
    });
});
