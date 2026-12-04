import { deviceInitialState } from '@suite-common/device';
import { Feature } from '@suite-common/message-system';
import { mockMessageSystemStateWithFeatureFlags } from '@suite-common/message-system/mocks';
import { type TokenAddress } from '@suite-common/tokens';
import { getNetwork } from '@suite-common/wallet-config';
import { mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { AppTabsRoutes, RootStackRoutes } from '@suite-native/navigation';
import { renderHookWithStoreProvider } from '@suite-native/test-utils-store';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { useEarnNoBalanceActions } from './useEarnNoBalanceActions';

const mockPopTo = jest.fn();

jest.mock('@react-navigation/native', () => ({
    ...jest.requireActual('@react-navigation/native'),
    useNavigation: () => ({ popTo: mockPopTo, navigate: jest.fn() }),
}));

const account = mockWalletAccount({ symbol: asNetworkSymbol('eth') });
const tokenContract = '0xdAC17F958D2ee523a2206206994597C13D831ec7' as TokenAddress;

type RenderNoBalanceActionsParams = {
    isRegionRestricted?: boolean;
    vaultTokenContract?: TokenAddress;
};

const renderNoBalanceActions = ({
    isRegionRestricted = false,
    vaultTokenContract,
}: RenderNoBalanceActionsParams = {}) =>
    renderHookWithStoreProvider(
        () =>
            useEarnNoBalanceActions({
                accountKey: account.key,
                tokenContract: vaultTokenContract,
            }),
        {
            preloadedState: {
                device: deviceInitialState,
                messageSystem: mockMessageSystemStateWithFeatureFlags(
                    { [Feature.regions.presenceRestriction]: isRegionRestricted },
                    { [Feature.regions.presenceRestriction]: { countries: ['US'] } },
                ),
                wallet: {
                    accounts: [account],
                    trading: { residence: { wasOnboardingVisited: false } },
                },
            },
        },
    );

describe(useEarnNoBalanceActions.name, () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    it('offers no buy or swap action when the region is restricted', async () => {
        const { result } = await renderNoBalanceActions({ isRegionRestricted: true });

        expect(result.current.handleBuyPress).toBeUndefined();
        expect(result.current.handleSwapPress).toBeUndefined();
        expect(result.current.handleReceivePress).toBeDefined();
    });

    it('offers buy and swap actions when the region is not restricted', async () => {
        const { result } = await renderNoBalanceActions();

        expect(result.current.handleBuyPress).toBeDefined();
        expect(result.current.handleSwapPress).toBeDefined();
    });

    it('opens buy with the native asset and the account preselected', async () => {
        const { result } = await renderNoBalanceActions();

        result.current.handleBuyPress?.();

        expect(mockPopTo).toHaveBeenCalledWith(RootStackRoutes.AppTabs, {
            screen: AppTabsRoutes.Trading,
            params: {
                tradingType: 'buy',
                selectedTradeableAssetCryptoId: getNetwork(account.symbol).tradeCryptoId,
                selectedReceiveAccountKey: account.key,
            },
        });
    });

    it('opens swap with the vault token and the account preselected', async () => {
        const { result } = await renderNoBalanceActions({ vaultTokenContract: tokenContract });

        result.current.handleSwapPress?.();

        expect(mockPopTo).toHaveBeenCalledWith(RootStackRoutes.AppTabs, {
            screen: AppTabsRoutes.Trading,
            params: {
                tradingType: 'exchange',
                selectedTradeableAssetCryptoId: `ethereum--${tokenContract.toLowerCase()}`,
                selectedReceiveAccountKey: account.key,
            },
        });
    });
});
