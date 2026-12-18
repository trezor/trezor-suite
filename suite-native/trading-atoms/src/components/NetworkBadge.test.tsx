import { getTranslation } from '@suite-native/intl';
import { renderWithBasicProvider } from '@suite-native/test-utils';
import { type NetworkSymbol, asNetworkSymbol } from '@trezor/network-module-types';

import { NetworkBadge } from './NetworkBadge';

describe('NetworkBadge', () => {
    const renderPlatformBadge = (symbol: NetworkSymbol) =>
        renderWithBasicProvider(<NetworkBadge symbol={symbol} />);

    it('should render badge with platform name', async () => {
        const { getByLabelText } = await renderPlatformBadge(asNetworkSymbol('eth'));

        expect(getByLabelText(getTranslation('moduleTrading.networkName'))).toHaveTextContent(
            'Ethereum',
        );
    });
});
