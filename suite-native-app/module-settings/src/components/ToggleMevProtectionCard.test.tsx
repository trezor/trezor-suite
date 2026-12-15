import { mockNetworksState } from '@suite-common/networks/mocks';
import { type BackendType } from '@suite-common/wallet-config';
import { blockchainInitialState, initialWalletSettingsState } from '@suite-common/wallet-core';
import { getTranslation } from '@suite-native/intl';
import { renderWithStoreProvider } from '@suite-native/test-utils-store';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { ToggleMevProtectionCard } from './ToggleMevProtectionCard';

const eth = asNetworkSymbol('eth');

describe('ToggleMevProtectionCard', () => {
    const renderCard = ({
        isMevProtectionEnabled = true,
        ethBackendType,
    }: {
        isMevProtectionEnabled?: boolean;
        ethBackendType?: BackendType;
    }) =>
        renderWithStoreProvider(<ToggleMevProtectionCard />, {
            preloadedState: {
                networks: mockNetworksState([eth]),
                wallet: {
                    blockchain: {
                        ...blockchainInitialState,
                        [eth]: {
                            ...blockchainInitialState[eth]!,
                            backends: ethBackendType
                                ? {
                                      selected: ethBackendType,
                                      urls: { [ethBackendType]: ['https://rpc.example'] },
                                  }
                                : {},
                        },
                    },
                    settings: {
                        ...initialWalletSettingsState,
                        enabledNetworks: [eth],
                        mevProtection: isMevProtectionEnabled,
                    },
                },
            },
        });

    const unavailableText = getTranslation(
        'moduleSettings.security.mevProtection.unavailableOnCustomBackend',
        { networks: 'Ethereum', count: 1 },
    );

    it('warns that MEV protection is not applied on a network with a custom RPC backend', async () => {
        const { getByText } = await renderCard({ ethBackendType: 'evm-rpc' });

        expect(getByText(unavailableText)).toBeOnTheScreen();
    });

    it('does not warn when the network uses a backend with the MEV relay', async () => {
        const { queryByText } = await renderCard({ ethBackendType: 'blockbook' });

        expect(queryByText(unavailableText)).not.toBeOnTheScreen();
    });

    it('does not warn when MEV protection is turned off', async () => {
        const { queryByText } = await renderCard({
            isMevProtectionEnabled: false,
            ethBackendType: 'evm-rpc',
        });

        expect(queryByText(unavailableText)).not.toBeOnTheScreen();
    });
});
