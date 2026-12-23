import { indexEvmAccounts } from '@suite-common/wallet-core';
import { mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { accountSearchFn } from '@suite-common/wallet-utils';
import { asAccountDescriptor } from '@trezor/network-module-suite-common-types';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { getAccountSearchLabels } from './accountSearchLabels';

it('finds a shared label even when its original network is filtered out', () => {
    const descriptor = asAccountDescriptor('0xabc');
    const ethereum = mockWalletAccount({ symbol: asNetworkSymbol('eth'), descriptor });
    const base = mockWalletAccount({ symbol: asNetworkSymbol('base'), descriptor });
    const accounts = [ethereum, base];
    const labels = { [ethereum.key]: 'Savings' };
    const search = (searchLabels: Record<string, string | undefined>) =>
        accounts.filter(account =>
            accountSearchFn(account, 'savings', {
                coinsFilter: base.symbol,
                accountLabel: searchLabels[account.key] ?? '',
            }),
        );

    expect(search(getAccountSearchLabels(labels, indexEvmAccounts(accounts)))).toEqual([base]);
    expect(search(getAccountSearchLabels(labels, new Map()))).toEqual([]);
});

it('prefers the Ethereum label and falls back to another network', () => {
    const descriptor = asAccountDescriptor('0xabc');
    const ethereum = mockWalletAccount({ symbol: asNetworkSymbol('eth'), descriptor });
    const base = mockWalletAccount({ symbol: asNetworkSymbol('base'), descriptor });
    const groups = indexEvmAccounts([base, ethereum]);

    expect(
        getAccountSearchLabels({ [base.key]: 'DeFi', [ethereum.key]: 'Savings' }, groups),
    ).toEqual({ [base.key]: 'Savings', [ethereum.key]: 'Savings' });
    expect(getAccountSearchLabels({ [base.key]: 'DeFi' }, groups)[ethereum.key]).toBe('DeFi');
});
