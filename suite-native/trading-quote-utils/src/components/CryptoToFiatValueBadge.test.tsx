import { act, renderWithStoreProvider } from '@suite-native/test-utils-store';
import { btcAsset, ethAsset, mockWalletFiatRatesAndSettings } from '@suite-native/trading-fixtures';

import { CryptoToFiatValueBadge, type CryptoToFiatValueBadgeProps } from './CryptoToFiatValueBadge';

const SATOSHI_UNIT = 3;

jest.mock('@suite-common/fiat-services', () => ({
    ...jest.requireActual('@suite-common/fiat-services'),
    fetchCurrentFiatRates: () => Promise.resolve(null),
}));

jest.mock('./CryptoToFiatValueBadge', () => jest.requireActual('./CryptoToFiatValueBadge'));

describe('CryptoToFiatValueBadge', () => {
    const getPreloadedState = () => ({
        wallet: mockWalletFiatRatesAndSettings(),
    });

    const renderCryptoToFiatValueBadge = async (props: CryptoToFiatValueBadgeProps) => {
        const res = await renderWithStoreProvider(<CryptoToFiatValueBadge {...props} />, {
            preloadedState: getPreloadedState(),
        });

        // await mocked loading of rates
        await act(() => Promise.resolve());

        return res;
    };

    it('should render nothing when no rate is loaded', async () => {
        const { root } = await renderCryptoToFiatValueBadge({
            amount: '1',
            cryptoId: ethAsset.cryptoId,
        });

        expect(root).toBeEmptyElement();
    });

    it.each([undefined, ''])(
        'should render nothing when cryptoValue is [%s]',
        async cryptoValue => {
            const { root } = await renderCryptoToFiatValueBadge({
                amount: cryptoValue,
                cryptoId: btcAsset.cryptoId,
            });

            expect(root).toBeEmptyElement();
        },
    );

    it('should render rate for 0', async () => {
        const { getByText } = await renderCryptoToFiatValueBadge({
            amount: '0',
            cryptoId: btcAsset.cryptoId,
        });

        expect(getByText('$0.00')).toBeOnTheScreen();
    });

    it('should render rate otherwise', async () => {
        const { getByText } = await renderCryptoToFiatValueBadge({
            amount: '1',
            cryptoId: btcAsset.cryptoId,
        });

        expect(getByText('$50,000.00')).toBeOnTheScreen();
    });

    it('should render the exact value in sats', async () => {
        const { getByText } = await renderWithStoreProvider(
            <CryptoToFiatValueBadge amount="0.1" cryptoId={ethAsset.cryptoId} />,
            {
                preloadedState: {
                    wallet: {
                        settings: { localCurrency: 'btc', bitcoinAmountUnit: SATOSHI_UNIT },
                        fiat: { current: { 'eth-btc': { rate: 0.03 } } },
                    },
                },
            },
        );

        expect(getByText('300,000 sat')).toBeOnTheScreen();
    });
});
