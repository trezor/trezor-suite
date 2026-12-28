import { toTokenAddress } from '@suite-common/tokens';
import { mockAccountToken, mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { pickFlowAccount } from './flowUtils';

const BTC = asNetworkSymbol('btc');
const ETH = asNetworkSymbol('eth');
const USDC = toTokenAddress('0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48');

const nativeSegwit = mockWalletAccount({
    symbol: BTC,
    accountType: 'normal',
    availableBalance: '1000',
});
const legacy = mockWalletAccount({ symbol: BTC, accountType: 'legacy', availableBalance: '9000' });
const ethereum = mockWalletAccount({
    symbol: ETH,
    availableBalance: '5',
    tokens: [mockAccountToken({ contract: USDC, balance: '250' })],
});
const accounts = [legacy, nativeSegwit, ethereum];

describe(pickFlowAccount.name, () => {
    it('receives on the default address type', () => {
        expect(
            pickFlowAccount({
                kind: 'receive',
                accounts,
                asset: { networkSymbol: BTC, contractAddress: undefined },
            }),
        ).toBe(nativeSegwit);
    });

    it('sends from the address type that holds the most', () => {
        expect(
            pickFlowAccount({
                kind: 'send',
                accounts,
                asset: { networkSymbol: BTC, contractAddress: undefined },
            }),
        ).toBe(legacy);
    });

    it('keeps to the address type the page is narrowed to', () => {
        expect(
            pickFlowAccount({
                kind: 'receive',
                accounts,
                asset: { networkSymbol: BTC, contractAddress: undefined },
                accountType: 'legacy',
            }),
        ).toBe(legacy);
    });

    it('finds nothing on a network the account does not have', () => {
        expect(
            pickFlowAccount({
                kind: 'receive',
                accounts: [nativeSegwit],
                asset: { networkSymbol: ETH, contractAddress: undefined },
            }),
        ).toBeUndefined();
    });
});
