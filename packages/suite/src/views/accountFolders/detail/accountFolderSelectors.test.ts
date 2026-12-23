import { mockNetworksState } from '@suite-common/networks/mocks';
import { mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { asAccountDescriptor } from '@trezor/network-module-suite-common-types';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { ETH, getEthAssetState } from '#src/views/home/AssetDetail/assetDetailTestState';

import { selectAccountFolderAssets } from './accountFolderSelectors';

describe('account folder totals', () => {
    const accounts = ['0.1', '0.2', '1', '0'].map((formattedBalance, index) =>
        mockWalletAccount({
            symbol: ETH,
            index,
            descriptor: asAccountDescriptor(`eth${index}`),
            formattedBalance,
        }),
    );
    const keys = accounts.map(account => account.key);

    it('sums only funded members of the folder and omits the others from the breakdown', () => {
        const state = getEthAssetState({ accounts, ethRate: 100 });
        const { assets, total } = selectAccountFolderAssets(
            state,
            keys.filter((_, index) => index !== 2),
        );

        expect(total?.toFixed()).toBe('30');
        expect(assets).toHaveLength(1);
        expect(assets[0]?.amount.toFixed()).toBe('0.3');
        expect(assets[0]?.holders.map(holder => holder.accountKey)).toEqual(keys.slice(0, 2));
    });

    it('excludes unavailable accounts while marking the remaining balance as partial', () => {
        const failed = mockWalletAccount({ symbol: ETH, formattedBalance: '8' }, undefined, {
            failed: true,
            error: 'Unavailable',
        });
        const state = getEthAssetState({ accounts: [...accounts, failed], ethRate: 100 });
        const { total, isApproximate } = selectAccountFolderAssets(state, [...keys, failed.key]);

        expect(total?.toFixed()).toBe('130');
        expect(isApproximate).toBe(true);
    });

    it('keeps ETH balances and their prices separate by network even at the same address', () => {
        const base = asNetworkSymbol('base');
        const baseAccount = mockWalletAccount({
            symbol: base,
            descriptor: asAccountDescriptor('eth0'),
            formattedBalance: '0.5',
        });
        const state = getEthAssetState({ accounts: [...accounts, baseAccount], ethRate: 100 });
        state.networks = mockNetworksState([ETH, base]);
        state.wallet.settings.enabledNetworks = [ETH, base];

        const { assets } = selectAccountFolderAssets(state, [...keys, baseAccount.key]);

        expect(
            assets.map(({ networkSymbol, amount, rate }) => [
                networkSymbol,
                amount.toFixed(),
                rate,
            ]),
        ).toEqual([
            [ETH, '1.3', 100],
            [base, '0.5', undefined],
        ]);
    });

    it('lists unpriced assets last regardless of account order and marks the total as partial', () => {
        const btc = asNetworkSymbol('btc');
        const bitcoin = mockWalletAccount({ symbol: btc, formattedBalance: '0.1' });
        const state = getEthAssetState({ accounts: [bitcoin, ...accounts], ethRate: 100 });
        state.networks = mockNetworksState([ETH, btc]);
        state.wallet.settings.enabledNetworks = [ETH, btc];

        for (const members of [
            [bitcoin.key, ...keys],
            [...keys, bitcoin.key],
        ]) {
            const result = selectAccountFolderAssets(state, members);
            expect(result.assets.map(asset => asset.networkSymbol)).toEqual([ETH, btc]);
            expect(result.total?.toFixed()).toBe('130');
            expect(result.isApproximate).toBe(true);
        }
    });

    it('distinguishes a missing rate from an empty folder', () => {
        const state = getEthAssetState({ accounts });

        expect(selectAccountFolderAssets(state, keys).total).toBeUndefined();
        for (const account of accounts) {
            const { total } = selectAccountFolderAssets(state, account.key);
            expect(total?.toFixed()).toBe(account.formattedBalance === '0' ? '0' : undefined);
        }
        expect(selectAccountFolderAssets(state, []).total?.toFixed()).toBe('0');
    });
});
