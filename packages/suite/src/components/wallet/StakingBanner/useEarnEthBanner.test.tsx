import '@suite-common/test-utils/globalOverrides';

import { useAllYieldOpportunities } from '@suite-common/earn-stablecoin-api';
import { createTestCompositionRoot } from '@suite-common/test-utils';
import { mockYieldVault } from '@suite-common/wallet-core/mocks';
import { mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { getWrappedNativeToken } from '@trezor/network-ethereum/constants';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { renderHookWithProviders } from '#src/support/test-utils/hooksHelper';

import { useEarnEthBanner } from './useEarnEthBanner';
import { type MockSuiteState, mockInitialAppState } from '../../../../mocks/mockInitialAppState';

jest.mock('@suite-common/earn-stablecoin-api', () => ({
    ...jest.requireActual('@suite-common/earn-stablecoin-api'),
    useAllYieldOpportunities: jest.fn(),
}));
jest.mock('@suite-common/earn-staking', () => ({
    ...jest.requireActual('@suite-common/earn-staking'),
    useNetworkStakingRate: () => ({ rate: 3 }),
}));

const account = mockWalletAccount({ symbol: asNetworkSymbol('eth') });
const { token } = mockYieldVault();
const wethToken = { ...token, ...getWrappedNativeToken('eth') };

const renderBanner = (query: Partial<ReturnType<typeof useAllYieldOpportunities>>) => {
    jest.mocked(useAllYieldOpportunities).mockReturnValue(
        query as ReturnType<typeof useAllYieldOpportunities>,
    );
    const { services } = createTestCompositionRoot<void, MockSuiteState>({
        preloadedState: mockInitialAppState,
    });

    return renderHookWithProviders(services, () => useEarnEthBanner(account)).result.current;
};

describe('useEarnEthBanner', () => {
    it.each([
        { enter: true, expected: { hasYieldOption: true, apy: 5 } },
        { enter: false, expected: { hasYieldOption: false, apy: 3 } },
    ])('offers a vault only when it takes deposits: $enter', ({ enter, expected }) => {
        const vault = mockYieldVault({ token: wethToken, status: { enter, exit: true } });

        expect(renderBanner({ data: [vault], isPending: false })).toEqual({
            isResolving: false,
            ...expected,
        });
    });

    it('waits for the vaults', () => {
        expect(renderBanner({ isPending: true }).isResolving).toBe(true);
    });
});
