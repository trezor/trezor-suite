import { renderWithBasicProvider } from '@suite-native/test-utils';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { NetworkSymbolExtendedFormatter } from './NetworkSymbolExtendedFormatter';

describe('NetworkSymbolExtendedFormatter', () => {
    it('should render symbol uppercase', async () => {
        const { getByText } = await renderWithBasicProvider(
            <NetworkSymbolExtendedFormatter symbol={asNetworkSymbol('btc')} />,
        );

        expect(getByText('BTC')).toBeTruthy();
    });
});
