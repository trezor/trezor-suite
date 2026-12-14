import { deviceInitialState } from '@suite-common/device';
import { Feature } from '@suite-common/message-system';
import { mockMessageSystemStateWithFeatureFlags } from '@suite-common/message-system/mocks';
import { type TokenAddress, toTokenAddress } from '@suite-common/tokens';
import { type AccountKey } from '@suite-common/wallet-types';
import { AppTabsRoutes, RootStackRoutes } from '@suite-native/navigation';
import { renderHookWithStoreProvider } from '@suite-native/test-utils-store';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { useEarnNoBalanceActions } from './useEarnNoBalanceActions';

const mockPopTo = jest.fn();

jest.mock('@react-navigation/native', () => ({
    ...jest.requireActual('@react-navigation/native'),
    useNavigation: () => ({ popTo: mockPopTo, navigate: jest.fn() }),
}));

const accountKey = 'eth-account-key' as AccountKey;

const renderNoBalanceActions = ({
    isRegionRestricted = false,
    tokenContract,
    symbol = 'eth',
}: { isRegionRestricted?: boolean; tokenContract?: TokenAddress; symbol?: string } = {}) =>
    renderHookWithStoreProvider(
        () =>
            useEarnNoBalanceActions({
                accountKey,
                networkSymbol: asNetworkSymbol(symbol),
                tokenContract,
            }),
        {
            preloadedState: {
                device: deviceInitialState,
                messageSystem: mockMessageSystemStateWithFeatureFlags(
                    { [Feature.regions.presenceRestriction]: isRegionRestricted },
                    { [Feature.regions.presenceRestriction]: { countries: ['US'] } },
                ),
                wallet: { trading: { residence: { wasOnboardingVisited: false } } },
            },
        },
    );

describe(useEarnNoBalanceActions.name, () => {
    it('offers no buy or swap action when the region is restricted', async () => {
        const { result } = await renderNoBalanceActions({ isRegionRestricted: true });

        expect(result.current.handleBuyPress).toBeUndefined();
        expect(result.current.handleSwapPress).toBeUndefined();
        expect(result.current.handleReceivePress).toBeDefined();
    });

    it('keeps testnet funding on Receive', async () => {
        const { result } = await renderNoBalanceActions({ symbol: 'tsep' });

        expect(result.current.handleBuyPress).toBeUndefined();
        expect(result.current.handleSwapPress).toBeUndefined();
        expect(result.current.handleReceivePress).toBeDefined();
    });

    it('opens Buy with the native staking asset', async () => {
        const { result } = await renderNoBalanceActions();

        result.current.handleBuyPress?.();

        expect(mockPopTo).toHaveBeenLastCalledWith(RootStackRoutes.AppTabs, {
            screen: AppTabsRoutes.Trading,
            params: { tradingType: 'buy', prefillReceive: { cryptoId: 'ethereum', accountKey } },
        });
    });

    it('opens Swap with the vault token on its network as the receive asset', async () => {
        const tokenContract = toTokenAddress('0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48');
        const { result } = await renderNoBalanceActions({ tokenContract });

        result.current.handleSwapPress?.();

        expect(mockPopTo).toHaveBeenLastCalledWith(RootStackRoutes.AppTabs, {
            screen: AppTabsRoutes.Trading,
            params: {
                tradingType: 'exchange',
                prefillReceive: {
                    cryptoId: 'ethereum--0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48',
                    accountKey,
                },
            },
        });
    });
});
