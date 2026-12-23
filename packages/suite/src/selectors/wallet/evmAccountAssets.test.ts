import { mockNetworksState } from '@suite-common/networks/mocks';
import { toTokenAddress } from '@suite-common/tokens';
import { mockAccountToken, mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { asAccountDescriptor } from '@trezor/network-module-suite-common-types';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { ETH, getEthAssetState } from '#src/views/home/AssetDetail/assetDetailTestState';

import { selectEvmAccountAssets } from './evmAccountAssets';

it('keeps funded tokens and unpriced native assets when the Ethereum balance is zero', () => {
    const descriptor = asAccountDescriptor('0xabc');
    const contract = toTokenAddress('0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48');
    const ethereum = mockWalletAccount({
        symbol: ETH,
        descriptor,
        formattedBalance: '0',
        tokens: [mockAccountToken({ contract, symbol: 'USDC', balance: '3', decimals: 6 })],
    });
    const base = mockWalletAccount({
        symbol: asNetworkSymbol('base'),
        descriptor,
        formattedBalance: '0.000000000000000001',
    });
    const state = getEthAssetState({ accounts: [ethereum, base] });
    state.networks = mockNetworksState([ETH, base.symbol]);
    state.wallet.settings.enabledNetworks = [ETH, base.symbol];
    state.tokenDefinitions = {
        [ETH]: {
            coin: { data: [contract], error: false, isLoading: false, hide: [], show: [] },
        },
    };

    const { listed, zeroBalance } = selectEvmAccountAssets(state, ethereum.key);

    expect(listed.map(({ section }) => [section.account.symbol, section.type])).toEqual([
        [ETH, 'token'],
        [base.symbol, 'account'],
    ]);
    expect(zeroBalance).toEqual([]);
});
