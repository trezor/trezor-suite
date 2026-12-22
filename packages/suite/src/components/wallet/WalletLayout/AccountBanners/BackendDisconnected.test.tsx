import '@suite-common/test-utils/globalOverrides';

import { screen } from '@testing-library/react';

import { createTestCompositionRoot } from '@suite-common/test-utils';
import { type Blockchain, type ConnectionStatus } from '@suite-common/wallet-types';
import { mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { getAccountIdentity } from '@suite-common/wallet-utils';
import { type NetworkSymbol, asNetworkSymbol } from '@trezor/network-module-types';

import { renderWithProviders } from '#src/support/test-utils/hooksHelper';

import { AccountBackendDisconnected } from './BackendDisconnected';
import { type MockSuiteState, mockInitialAppState } from '../../../../../mocks/mockInitialAppState';

const btc = asNetworkSymbol('btc');
const eth = asNetworkSymbol('eth');

const connecting: ConnectionStatus = { connected: false };
const connected: ConnectionStatus = { connected: true };
const failed: ConnectionStatus = {
    connected: false,
    error: 'websocket_timeout',
    errorCode: 'Backend_Error',
};
const dropped: ConnectionStatus = {
    connected: false,
    error: 'Backend_Disconnected',
    errorCode: 'Backend_Disconnected',
};

const renderBanner = (
    symbol: NetworkSymbol,
    status: ConnectionStatus,
    identityConnections?: Blockchain['identityConnections'],
) => {
    const { wallet } = mockInitialAppState;
    const { services } = createTestCompositionRoot<void, MockSuiteState>({
        preloadedState: {
            ...mockInitialAppState,
            wallet: {
                ...wallet,
                blockchain: {
                    ...wallet.blockchain,
                    [symbol]: { ...wallet.blockchain[symbol], ...status, identityConnections },
                },
            },
        },
    });

    renderWithProviders(
        services,
        <AccountBackendDisconnected account={mockWalletAccount({ symbol })} />,
    );
};

const queryBanner = () => screen.queryByTestId('@wallet/account-banner/backend-disconnected');

describe('AccountBackendDisconnected', () => {
    it.each([
        { name: 'still connecting for the first time', status: connecting, isShown: false },
        { name: 'connected', status: connected, isShown: false },
        { name: 'failed to connect', status: failed, isShown: true },
        { name: 'dropped', status: dropped, isShown: true },
    ])('backend $name: warning shown $isShown', ({ status, isShown }) => {
        renderBanner(btc, status);

        expect(queryBanner() !== null).toBe(isShown);
    });

    it('warns when only the connection of the account itself failed', () => {
        const identity = getAccountIdentity(mockWalletAccount({ symbol: eth }));
        renderBanner(eth, connected, { [identity]: failed });

        expect(queryBanner()).not.toBeNull();
    });
});
