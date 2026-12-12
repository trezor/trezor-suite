import { act } from '@testing-library/react';

import { mockNetworksState } from '@suite-common/networks/mocks';
import { createTestCompositionRoot, renderHookWithStoreProvider } from '@suite-common/test-utils';
import { type Account } from '@suite-common/wallet-types';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { useYieldAccountsVisibility } from './useYieldAccountsVisibility';
import { type MockSuiteState } from '../../../../../../mocks/mockInitialAppState';
import { type YieldAccountOpportunity } from '../types';

const createTestServices = () =>
    createTestCompositionRoot<void, MockSuiteState>({
        preloadedState: {
            networks: mockNetworksState([asNetworkSymbol('eth'), asNetworkSymbol('base')]),
        },
    }).services;

const ethSymbol = asNetworkSymbol('eth');
const baseSymbol = asNetworkSymbol('base');

const createMockAccount = (overrides: Partial<Account>): Account =>
    ({
        key: 'default-key',
        index: 0,
        symbol: ethSymbol,
        networkType: 'ethereum',
        accountType: 'normal',
        formattedBalance: '0',
        descriptor: '0x123',
        tokens: [],
        ...overrides,
    }) as Account;

const createMockOpportunity = (
    account: Account,
    vaultId: string,
    balances: Partial<
        Pick<
            YieldAccountOpportunity,
            'hasVaultPosition' | 'hasRewardsData' | 'depositedAmount' | 'additionalDepositAmount'
        >
    > = {},
): YieldAccountOpportunity => ({
    key: `${vaultId}:${account.key}`,
    account,
    networkSymbol: account.symbol,
    vault: { id: vaultId } as YieldAccountOpportunity['vault'],
    matchedInputToken: undefined,
    hasVaultPosition: false,
    hasRewardsData: false,
    depositedAmount: '0',
    additionalDepositAmount: '0',
    depositedSymbol: 'usdc' as YieldAccountOpportunity['depositedSymbol'],
    depositedContractAddress: null,
    depositedDecimals: 6,
    apyPercentage: 5,
    ...balances,
});

describe('useYieldAccountsVisibility', () => {
    describe('vault fallback selection', () => {
        it('should pick the lowest-index account as fallback when no opportunity has rewards data', () => {
            const eth2 = createMockAccount({
                key: 'eth-2' as Account['key'],
                index: 2,
            });
            const eth1 = createMockAccount({
                key: 'eth-1' as Account['key'],
                index: 1,
            });
            const eth0 = createMockAccount({
                key: 'eth-0' as Account['key'],
                index: 0,
            });

            const yieldAccountOpportunities = [
                createMockOpportunity(eth2, 'vault-a'),
                createMockOpportunity(eth1, 'vault-a'),
                createMockOpportunity(eth0, 'vault-a'),
            ];

            const { result } = renderHookWithStoreProvider(
                () => useYieldAccountsVisibility({ yieldAccountOpportunities }),
                { services: createTestServices() },
            );

            expect(result.current.displayedYieldAccountOpportunities).toHaveLength(1);
            expect(result.current.displayedYieldAccountOpportunities[0]?.account?.key).toBe(
                'eth-0',
            );
            expect(result.current.hasHiddenYieldAccountOpportunities).toBe(true);
        });

        it('should pick the same account across all vaults on the same network', () => {
            const eth2 = createMockAccount({
                key: 'eth-2' as Account['key'],
                index: 2,
            });
            const eth0 = createMockAccount({
                key: 'eth-0' as Account['key'],
                index: 0,
            });

            const yieldAccountOpportunities = [
                createMockOpportunity(eth2, 'vault-a'),
                createMockOpportunity(eth0, 'vault-a'),
                createMockOpportunity(eth2, 'vault-b'),
                createMockOpportunity(eth0, 'vault-b'),
            ];

            const { result } = renderHookWithStoreProvider(
                () => useYieldAccountsVisibility({ yieldAccountOpportunities }),
                { services: createTestServices() },
            );

            const fallbackKeys = result.current.displayedYieldAccountOpportunities.map(
                opportunity => opportunity.account?.key,
            );

            expect(fallbackKeys).toEqual(['eth-0', 'eth-0']);
        });

        it('should pick the lowest-index account when accounts have equal non-zero token balances', () => {
            const eth2 = createMockAccount({
                key: 'eth-2' as Account['key'],
                index: 2,
            });
            const eth1 = createMockAccount({
                key: 'eth-1' as Account['key'],
                index: 1,
            });
            const eth0 = createMockAccount({
                key: 'eth-0' as Account['key'],
                index: 0,
            });

            const equalAvailableBalance = '10';
            const yieldAccountOpportunities = [
                {
                    ...createMockOpportunity(eth2, 'vault-a'),
                    additionalDepositAmount: equalAvailableBalance,
                },
                {
                    ...createMockOpportunity(eth1, 'vault-a'),
                    additionalDepositAmount: equalAvailableBalance,
                },
                {
                    ...createMockOpportunity(eth0, 'vault-a'),
                    additionalDepositAmount: equalAvailableBalance,
                },
            ];

            const { result } = renderHookWithStoreProvider(
                () => useYieldAccountsVisibility({ yieldAccountOpportunities }),
                { services: createTestServices() },
            );

            expect(result.current.displayedYieldAccountOpportunities).toHaveLength(1);
            expect(result.current.displayedYieldAccountOpportunities[0]?.account?.key).toBe(
                'eth-0',
            );
        });

        it('should prefer normal accountType over ledger when balances are equal but non-zero', () => {
            const baseLedger0 = createMockAccount({
                key: 'base-ledger-0' as Account['key'],
                symbol: baseSymbol,
                networkType: 'ethereum',
                accountType: 'ledger',
                index: 0,
            });
            const baseNormal3 = createMockAccount({
                key: 'base-normal-3' as Account['key'],
                symbol: baseSymbol,
                networkType: 'ethereum',
                accountType: 'normal',
                index: 3,
            });

            const equalAvailableBalance = '10';
            const yieldAccountOpportunities = [
                {
                    ...createMockOpportunity(baseLedger0, 'vault-a'),
                    additionalDepositAmount: equalAvailableBalance,
                },
                {
                    ...createMockOpportunity(baseNormal3, 'vault-a'),
                    additionalDepositAmount: equalAvailableBalance,
                },
            ];

            const { result } = renderHookWithStoreProvider(
                () => useYieldAccountsVisibility({ yieldAccountOpportunities }),
                { services: createTestServices() },
            );

            expect(result.current.displayedYieldAccountOpportunities).toHaveLength(1);
            expect(result.current.displayedYieldAccountOpportunities[0]?.account?.key).toBe(
                'base-normal-3',
            );
        });

        it('should prefer normal accountType over ledger even when index is higher', () => {
            const baseLedger0 = createMockAccount({
                key: 'base-ledger-0' as Account['key'],
                symbol: baseSymbol,
                networkType: 'ethereum',
                accountType: 'ledger',
                index: 0,
            });
            const baseNormal5 = createMockAccount({
                key: 'base-normal-5' as Account['key'],
                symbol: baseSymbol,
                networkType: 'ethereum',
                accountType: 'normal',
                index: 5,
            });

            const yieldAccountOpportunities = [
                createMockOpportunity(baseLedger0, 'vault-a'),
                createMockOpportunity(baseNormal5, 'vault-a'),
            ];

            const { result } = renderHookWithStoreProvider(
                () => useYieldAccountsVisibility({ yieldAccountOpportunities }),
                { services: createTestServices() },
            );

            expect(result.current.displayedYieldAccountOpportunities).toHaveLength(1);
            expect(result.current.displayedYieldAccountOpportunities[0]?.account?.key).toBe(
                'base-normal-5',
            );
        });

        it('keeps the expanded account list through a price refresh and hides only the empty account on collapse', () => {
            const holder = createMockAccount({ key: 'eth-2' as Account['key'], index: 2 });
            const funded = createMockAccount({ key: 'eth-1' as Account['key'], index: 1 });
            const empty = createMockAccount({ key: 'eth-0' as Account['key'], index: 0 });
            const spendable = createMockOpportunity(funded, 'vault-a', {
                hasRewardsData: true,
                additionalDepositAmount: '3',
            });
            const unpriced = createMockOpportunity(holder, 'vault-a', { hasVaultPosition: true });
            const priced = { ...unpriced, hasRewardsData: true, depositedAmount: '2.5' };
            const fallback = createMockOpportunity(empty, 'vault-a');

            const { result, rerender } = renderHookWithStoreProvider(useYieldAccountsVisibility, {
                services: createTestServices(),
                initialProps: { yieldAccountOpportunities: [unpriced, spendable, fallback] },
            });

            expect(result.current.displayedYieldAccountOpportunities).not.toContainEqual(fallback);
            act(() => result.current.toggleIsExpanded());
            expect(result.current.displayedYieldAccountOpportunities).toEqual([
                unpriced,
                spendable,
                fallback,
            ]);

            rerender({ yieldAccountOpportunities: [priced, spendable, fallback] });
            expect(result.current.displayedYieldAccountOpportunities).toEqual([
                priced,
                spendable,
                fallback,
            ]);
            act(() => result.current.toggleIsExpanded());

            expect(result.current.displayedYieldAccountOpportunities).toEqual([priced, spendable]);
        });
    });
});
