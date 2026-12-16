import { type PropsWithChildren } from 'react';

import { toTokenAddress } from '@suite-common/tokens';
import { type TradingAssetOption } from '@suite-common/trading';
import { ReceiveStackRoutes } from '@suite-native/navigation';
import { renderWithStoreProvider } from '@suite-native/test-utils-store';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { ReceiveAccountsScreen } from './ReceiveAccountsScreen';

const mockAccountsList = jest.fn();
const mockAssetAccountsList = jest.fn();
const mockNavigateToReceiveAddressScreen = jest.fn();

jest.mock('@suite-native/navigation', () => ({
    ...jest.requireActual('@suite-native/navigation'),
    Screen: ({ children }: PropsWithChildren) => children,
}));

jest.mock('@suite-native/accounts', () => ({
    AccountsList: (props: object) => {
        mockAccountsList(props);

        return null;
    },
}));

jest.mock('@suite-native/assets', () => ({
    AssetAccountsList: (props: object) => {
        mockAssetAccountsList(props);

        return null;
    },
}));

jest.mock('../components/ReceiveAccountsHeader', () => ({
    ReceiveAccountsHeader: () => null,
}));

jest.mock('../hooks/useReceiveNavigation', () => ({
    useReceiveNavigation: () => ({
        navigateToReceiveAddressScreen: mockNavigateToReceiveAddressScreen,
    }),
}));

const ETH = asNetworkSymbol('eth');
const USDC_CONTRACT = toTokenAddress('0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48');

const nativeAsset: TradingAssetOption = {
    id: 'eth' as TradingAssetOption['id'],
    coingeckoId: 'ethereum',
    networkName: 'Ethereum',
    networkSymbol: ETH,
    name: 'Ethereum',
    symbol: ETH,
    displaySymbol: 'ETH',
    isNativeToken: true,
    contractAddress: null,
};

const tokenAsset: TradingAssetOption = {
    id: 'eth-usdc' as TradingAssetOption['id'],
    coingeckoId: 'usd-coin',
    networkName: 'Ethereum',
    networkSymbol: ETH,
    name: 'USD Coin',
    symbol: 'USDC',
    displaySymbol: 'USDC',
    isNativeToken: false,
    contractAddress: USDC_CONTRACT,
};

const renderScreen = (asset: TradingAssetOption) =>
    renderWithStoreProvider(
        <ReceiveAccountsScreen
            route={{
                key: 'receive-accounts',
                name: ReceiveStackRoutes.ReceiveAccounts,
                params: { asset, closeActionType: 'back' },
            }}
            navigation={{} as never}
        />,
        {
            preloadedState: {
                device: { selectedDevice: null, devices: [], buttonRequestsByPath: {} },
            },
        },
    );

describe('ReceiveAccountsScreen', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    it('renders the account-first list filtered to the network for a native token', async () => {
        await renderScreen(nativeAsset);

        expect(mockAccountsList).toHaveBeenCalledWith(
            expect.objectContaining({
                networkFilter: [ETH],
                onSelectAccount: mockNavigateToReceiveAddressScreen,
            }),
        );
        expect(mockAssetAccountsList).not.toHaveBeenCalled();
    });

    it('renders the asset-first list for a token', async () => {
        await renderScreen(tokenAsset);

        expect(mockAssetAccountsList).toHaveBeenCalledWith(
            expect.objectContaining({
                networkSymbol: ETH,
                contractAddress: USDC_CONTRACT,
                onSelectAccount: mockNavigateToReceiveAddressScreen,
            }),
        );
        expect(mockAccountsList).not.toHaveBeenCalled();
    });
});
