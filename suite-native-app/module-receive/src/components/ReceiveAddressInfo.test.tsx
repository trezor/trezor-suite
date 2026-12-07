import { getTranslation } from '@suite-native/intl';
import { renderWithBasicProvider } from '@suite-native/test-utils';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { ReceiveAddressInfo } from './ReceiveAddressInfo';

describe('ReceiveAddressInfo', () => {
    it('shows the shared assets and tokens information for an Ethereum account', async () => {
        const { getByText } = await renderWithBasicProvider(
            <ReceiveAddressInfo networkSymbol={asNetworkSymbol('eth')} isTokenAddress={false} />,
        );

        expect(
            getByText(
                getTranslation('moduleReceive.receiveAddressCard.alert.sharedAssetsAndTokens'),
            ),
        ).toBeOnTheScreen();
    });

    it('shows the shared assets and tokens information for an Ethereum token', async () => {
        const { getByText } = await renderWithBasicProvider(
            <ReceiveAddressInfo networkSymbol={asNetworkSymbol('eth')} isTokenAddress />,
        );

        expect(
            getByText(
                getTranslation('moduleReceive.receiveAddressCard.alert.sharedAssetsAndTokens'),
            ),
        ).toBeOnTheScreen();
    });

    it('does not show the shared assets and tokens information for a Bitcoin account', async () => {
        const { queryByText } = await renderWithBasicProvider(
            <ReceiveAddressInfo networkSymbol={asNetworkSymbol('btc')} isTokenAddress={false} />,
        );

        expect(
            queryByText(
                getTranslation('moduleReceive.receiveAddressCard.alert.sharedAssetsAndTokens'),
            ),
        ).not.toBeOnTheScreen();
    });

    it('keeps the network-address information for tokens on other networks', async () => {
        const { getByText } = await renderWithBasicProvider(
            <ReceiveAddressInfo networkSymbol={asNetworkSymbol('sol')} isTokenAddress />,
        );

        expect(
            getByText(
                getTranslation('moduleReceive.receiveAddressCard.alert.token', {
                    networkName: 'Solana',
                }),
            ),
        ).toBeOnTheScreen();
    });

    it('keeps the long-address information for Cardano', async () => {
        const { getByText } = await renderWithBasicProvider(
            <ReceiveAddressInfo networkSymbol={asNetworkSymbol('ada')} isTokenAddress={false} />,
        );

        expect(
            getByText(getTranslation('moduleReceive.receiveAddressCard.alert.longCardanoAddress')),
        ).toBeOnTheScreen();
    });
});
