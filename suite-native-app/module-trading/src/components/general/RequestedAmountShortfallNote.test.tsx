import { type CryptoId } from 'invity-api';

import { type RequestedAmountShortfall } from '@suite-common/trading';

import { RequestedAmountShortfallNote } from './RequestedAmountShortfallNote';
import { renderWithTradingProvider } from '../../test-utils/tradingTestUtils';

describe('RequestedAmountShortfallNote', () => {
    const renderNote = (shortfall: RequestedAmountShortfall) =>
        renderWithTradingProvider(<RequestedAmountShortfallNote shortfall={shortfall} />);

    it('renders a fiat shortfall formatted in its currency', async () => {
        const { getByText } = await renderNote({
            shortfallRatio: 0.2,
            fiatShortfall: { amount: 2, currency: 'eur' },
        });

        expect(getByText('20% less to receive than requested (€2.00)')).toBeOnTheScreen();
    });

    it('renders a crypto shortfall formatted in its coin', async () => {
        const { getByText } = await renderNote({
            shortfallRatio: 0.5,
            cryptoShortfall: { amount: '0.001', cryptoId: 'bitcoin' as CryptoId },
        });

        expect(getByText('50% less to receive than requested (0.001 BTC)')).toBeOnTheScreen();
    });

    it('renders nothing when the shortfall has no amount', async () => {
        const { toJSON } = await renderNote({ shortfallRatio: 0.2 });

        expect(toJSON()).toBeNull();
    });
});
