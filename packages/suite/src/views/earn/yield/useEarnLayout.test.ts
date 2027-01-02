import { type GuardedQuery } from '@suite-common/react-query';
import { getYieldVaultContractAddress } from '@suite-common/wallet-core';
import { mockYieldVault } from '@suite-common/wallet-core/mocks';
import { mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { getEarnLayoutResult } from './useEarnLayout';

const symbol = asNetworkSymbol('eth');
const account = mockWalletAccount({ symbol });
const vault = mockYieldVault();

type VaultQuery = GuardedQuery & { data: typeof vault | null | undefined };

const getResult = (vaultQuery: Partial<VaultQuery>) =>
    getEarnLayoutResult({
        account,
        failure: null,
        routeParams: {
            symbol,
            accountIndex: 0,
            accountType: 'normal',
            vaultAddress: getYieldVaultContractAddress(vault) ?? undefined,
        },
        vaultQuery: {
            data: undefined,
            isError: false,
            isFetching: false,
            refetch: jest.fn(),
            ...vaultQuery,
        },
        type: 'deposit',
    });

describe('getEarnLayoutResult', () => {
    it('keeps the loaded vault when a refetch fails', () => {
        expect(getResult({ data: vault, isError: true })).toEqual({
            status: 'valid',
            account,
            vault,
        });
    });

    it('fails when the first load fails', () => {
        expect(getResult({ isError: true })).toEqual({
            status: 'invalid',
            reason: 'yield-opportunities-error',
        });
    });

    it('waits for the first load', () => {
        expect(getResult({ isFetching: true })).toEqual({ status: 'loading' });
    });

    it('reports a vault that a refetch no longer returns', () => {
        expect(getResult({ data: null })).toEqual({ status: 'invalid', reason: 'missing-vault' });
    });
});
