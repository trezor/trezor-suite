import { mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { asAccountDescriptor } from '@trezor/network-module-suite-common-types';
import { asNetworkSymbol } from '@trezor/network-module-types';

import {
    selectHiddenAccountKeys,
    selectLooseAccountKeys,
} from '#src/reducers/wallet/accountFolders';
import {
    ETH,
    ETH_ASSET_KEY,
    getEthAssetState,
} from '#src/views/home/AssetDetail/assetDetailTestState';

import {
    selectAccountLocations,
    selectPortfolio,
    selectPortfolioAsset,
} from './portfolioSelectors';

it('counts hidden and ungrouped balances once on Home and keeps disabled networks out', () => {
    const makeAccount = (index: number, formattedBalance: string) =>
        mockWalletAccount({
            symbol: ETH,
            index,
            descriptor: asAccountDescriptor(`eth${index}`),
            formattedBalance,
        });
    const savings = makeAccount(0, '0.1');
    const hidden = makeAccount(1, '0.2');
    const loose = makeAccount(2, '0.3');
    const accounts = [savings, hidden, loose];
    const bitcoin = mockWalletAccount({ symbol: asNetworkSymbol('btc'), formattedBalance: '0.3' });
    const state = getEthAssetState({ accounts: [...accounts, bitcoin], ethRate: 100 });
    state.wallet.accountFolders = {
        [savings.deviceState]: {
            folders: [{ id: 'one', name: 'Savings', accounts: [savings, hidden] }],
            hiddenAccounts: [hidden],
            looseAccounts: [savings, loose],
            tipSeen: true,
        },
    };

    expect(selectPortfolio(state).total?.toFixed()).toBe('60');
    expect(selectPortfolio(state).isApproximate).toBe(false);
    expect(
        selectPortfolioAsset(state, ETH_ASSET_KEY)?.holders.map(holder => holder.accountKey),
    ).toEqual(accounts.map(account => account.key));
    expect(selectAccountLocations(state).get(savings.key)).toMatchObject({
        name: 'Savings',
        accountKeys: [savings.key],
    });
    expect(selectAccountLocations(state).get(hidden.key)).toBe('hidden');
    expect(selectHiddenAccountKeys(state)).toEqual([hidden.key]);
    expect(selectLooseAccountKeys(state)).toEqual([loose.key]);
});
