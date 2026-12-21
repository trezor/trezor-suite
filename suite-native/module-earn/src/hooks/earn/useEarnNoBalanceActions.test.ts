import { deviceInitialState } from '@suite-common/device';
import { mockGeolocationStateInCountry } from '@suite-common/geolocation/mocks';
import { Feature } from '@suite-common/message-system';
import { mockMessageSystemStateWithFeatureFlags } from '@suite-common/message-system/mocks';
import { mockSuiteDevice } from '@suite-common/suite-types/mocks';
import { type TokenAddress, toTokenAddress } from '@suite-common/tokens';
import { getNetwork } from '@suite-common/wallet-config';
import { mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { AppTabsRoutes, ReceiveStackRoutes, RootStackRoutes } from '@suite-native/navigation';
import { renderHookWithStoreProvider } from '@suite-native/test-utils-store';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { useEarnNoBalanceActions } from './useEarnNoBalanceActions';

const mockNavigation = { popTo: jest.fn(), navigate: jest.fn() };

jest.mock('@react-navigation/native', () => ({
    ...jest.requireActual('@react-navigation/native'),
    useNavigation: () => mockNavigation,
}));

const account = mockWalletAccount({ symbol: asNetworkSymbol('eth') });
const testnetAccount = mockWalletAccount({ symbol: asNetworkSymbol('thod') });
const tokenContract = toTokenAddress('0xdAC17F958D2ee523a2206206994597C13D831ec7');
const device = mockSuiteDevice();
const compromisedDevice = {
    ...device,
    authenticityChecks: {
        firmwareRevision: { success: false, error: 'revision-mismatch' },
        firmwareHash: { success: true },
    },
} as const;

type RenderOptions = {
    isRegionRestricted?: boolean;
    selectedDevice?: typeof device;
    vaultTokenContract?: TokenAddress;
    walletAccount?: typeof account;
};

const renderNoBalanceActions = ({
    isRegionRestricted = false,
    selectedDevice = device,
    vaultTokenContract,
    walletAccount = account,
}: RenderOptions = {}) =>
    renderHookWithStoreProvider(
        () =>
            useEarnNoBalanceActions({
                accountKey: walletAccount.key,
                tokenContract: vaultTokenContract,
            }),
        {
            preloadedState: {
                device: { ...deviceInitialState, selectedDevice },
                appSettings: { isFirmwareRevisionCheckEnabled: true },
                messageSystem: mockMessageSystemStateWithFeatureFlags(
                    {
                        [Feature.regions.presenceRestriction]: isRegionRestricted,
                        [Feature.firmwareRevisionCheckMobile]: true,
                    },
                    { [Feature.regions.presenceRestriction]: { countries: ['US'] } },
                ),
                geolocation: mockGeolocationStateInCountry('US'),
                wallet: {
                    accounts: [walletAccount],
                    trading: { residence: { wasOnboardingVisited: false } },
                },
            },
        },
    );

describe(useEarnNoBalanceActions.name, () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    it('allows receiving the selected token but disables trading in restricted regions', async () => {
        const { result } = await renderNoBalanceActions({
            isRegionRestricted: true,
            vaultTokenContract: tokenContract,
        });

        expect(result.current.handleBuyPress).toBeUndefined();
        expect(result.current.handleSwapPress).toBeUndefined();
        result.current.handleReceivePress?.();
        expect(mockNavigation.navigate).toHaveBeenCalledWith(RootStackRoutes.ReceiveStack, {
            screen: ReceiveStackRoutes.ReceiveAddress,
            params: { accountKey: account.key, tokenContract, closeActionType: 'close' },
        });
    });

    it('allows only receiving on a testnet account', async () => {
        const { result } = await renderNoBalanceActions({ walletAccount: testnetAccount });

        expect(result.current.handleBuyPress).toBeUndefined();
        expect(result.current.handleSwapPress).toBeUndefined();
        expect(result.current.handleReceivePress).toBeDefined();
    });

    it('opens buy with the native asset and the account preselected', async () => {
        const { result } = await renderNoBalanceActions();

        result.current.handleBuyPress?.();

        expect(mockNavigation.popTo).toHaveBeenCalledWith(RootStackRoutes.AppTabs, {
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

        expect(mockNavigation.popTo).toHaveBeenCalledWith(RootStackRoutes.AppTabs, {
            screen: AppTabsRoutes.Trading,
            params: {
                tradingType: 'exchange',
                selectedTradeableAssetCryptoId: `ethereum--${tokenContract.toLowerCase()}`,
                selectedReceiveAccountKey: account.key,
            },
        });
    });

    it('blocks receiving after a hard firmware authenticity failure', async () => {
        const { result } = await renderNoBalanceActions({ selectedDevice: compromisedDevice });

        expect(result.current.handleReceivePress).toBeUndefined();
    });
});
