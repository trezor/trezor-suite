import { mockNetworksState } from '@suite-common/networks/mocks';
import { mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { asAccountDescriptor } from '@trezor/network-module-suite-common-types';
import { asNetworkSymbol } from '@trezor/network-module-types';

import {
    selectAccountFolders,
    selectHiddenAccountKeys,
    selectLooseAccountKeys,
} from '#src/reducers/wallet/accountFolders';
import { selectAccountFolderAssets } from '#src/views/accountFolders/detail/accountFolderSelectors';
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

it('counts hidden and unstate balances once on Home and keeps disabled networks out', () => {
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

it('places a shared address once and counts each network balance once', () => {
    const base = asNetworkSymbol('base');
    const descriptor = asAccountDescriptor('0x0000000000000000000000000000000000000001');
    const ethereum = mockWalletAccount({ symbol: ETH, descriptor, formattedBalance: '0.1' });
    const rollup = mockWalletAccount({ symbol: base, descriptor, formattedBalance: '0.2' });
    const accounts = [ethereum, rollup];
    const state = getEthAssetState({ accounts, ethRate: 100 });
    state.networks = mockNetworksState([ETH, base]);
    state.wallet.settings.enabledNetworks = [ETH, base];
    state.wallet.accountFolders = {
        [ethereum.deviceState]: {
            folders: [{ id: 'one', name: 'Savings', accounts: [rollup] }],
            hiddenAccounts: [],
            looseAccounts: [ethereum],
            tipSeen: true,
        },
    };

    const [folder] = selectAccountFolders(state);
    expect(folder?.accountKeys).toEqual([ethereum.key]);
    expect(selectLooseAccountKeys(state)).toEqual([]);
    expect(selectAccountLocations(state).get(rollup.key)).toBe(folder);
    const { assets } = selectAccountFolderAssets(state, folder?.accountKeys ?? []);
    expect(assets.map(asset => asset.amount.toFixed())).toEqual(['0.1', '0.2']);
    expect(selectPortfolio(state).assets).toEqual(assets);
});
