import { toTokenAddress } from '@suite-common/tokens';
import { type Account } from '@suite-common/wallet-types';
import { mockAccountToken, mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { asAccountDescriptor } from '@trezor/network-module-suite-common-types';
import { type NetworkSymbol, asNetworkSymbol } from '@trezor/network-module-types';

import { checkMove, getSpendableAmount } from './moveChecks';

const BTC = asNetworkSymbol('btc');
const ETH = asNetworkSymbol('eth');
const SOL = asNetworkSymbol('sol');
const XLM = asNetworkSymbol('xlm');
const XRP = asNetworkSymbol('xrp');
const TRX = asNetworkSymbol('trx');
const ADA = asNetworkSymbol('ada');

const TOKEN = toTokenAddress('0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48');

type MockAccountParams = {
    symbol: NetworkSymbol;
    descriptor: string;
    /** In the coin's smallest units, as accounts keep it. */
    availableBalance?: string;
    tokens?: Account['tokens'];
    empty?: boolean;
};

const mockAccount = ({ descriptor, availableBalance = '0', ...rest }: MockAccountParams) =>
    mockWalletAccount({
        ...rest,
        availableBalance,
        balance: availableBalance,
        descriptor: asAccountDescriptor(descriptor),
    });

const mockToken = (balance: string, standard: 'ERC20' | 'SPL' | 'SPL-2022' | 'TRC20' = 'ERC20') =>
    mockAccountToken({ contract: TOKEN, balance, standard, symbol: 'usdc', decimals: 6 });

describe(getSpendableAmount.name, () => {
    it('reads a coin from the available balance, in main units', () => {
        const account = mockAccount({ symbol: ETH, descriptor: 'source', availableBalance: '2' });

        expect(getSpendableAmount({ account, contractAddress: undefined }).isGreaterThan(0)).toBe(
            true,
        );
    });

    it('reads a token from the balance the account holds of it', () => {
        const account = mockAccount({
            symbol: ETH,
            descriptor: 'source',
            tokens: [mockToken('25')],
        });

        expect(getSpendableAmount({ account, contractAddress: TOKEN }).toFixed()).toBe('25');
    });
});

describe(checkMove.name, () => {
    const funded = '1000000000000000000';

    it('blocks a move from an account that holds nothing spendable', () => {
        const source = mockAccount({ symbol: ETH, descriptor: 'source' });
        const destination = mockAccount({ symbol: ETH, descriptor: 'destination' });

        expect(checkMove({ source, destination, contractAddress: undefined })).toEqual({
            status: 'blocked',
            reason: 'nothing-to-move',
        });
    });

    it('blocks a move to an account that has no network account yet', () => {
        const source = mockAccount({ symbol: ETH, descriptor: 'source', availableBalance: funded });

        expect(checkMove({ source, destination: undefined, contractAddress: undefined })).toEqual({
            status: 'blocked',
            reason: 'destination-network-missing',
        });
    });

    it('blocks a token move when the source has no coin for the fee', () => {
        const source = mockAccount({
            symbol: ETH,
            descriptor: 'source',
            tokens: [mockToken('25')],
        });
        const destination = mockAccount({ symbol: ETH, descriptor: 'destination' });

        expect(checkMove({ source, destination, contractAddress: TOKEN })).toEqual({
            status: 'blocked',
            reason: 'no-coin-for-fee',
        });
    });

    it('lets a token move through when the source has coin for the fee', () => {
        const source = mockAccount({
            symbol: ETH,
            descriptor: 'source',
            availableBalance: funded,
            tokens: [mockToken('25')],
        });
        const destination = mockAccount({ symbol: ETH, descriptor: 'destination' });

        expect(checkMove({ source, destination, contractAddress: TOKEN })).toEqual({
            status: 'ok',
            warnings: [],
            minimumAmount: undefined,
        });
    });

    it('blocks an amount above what the source can spend', () => {
        const source = mockAccount({
            symbol: ETH,
            descriptor: 'source',
            availableBalance: funded,
            tokens: [mockToken('25')],
        });
        const destination = mockAccount({ symbol: ETH, descriptor: 'destination' });

        expect(checkMove({ source, destination, contractAddress: TOKEN, amount: '26' })).toEqual({
            status: 'blocked',
            reason: 'amount-above-spendable',
        });
    });

    it.each([
        [XLM, '1'],
        [XRP, '1'],
        [SOL, '0.00089088'],
    ])('asks for a minimum first amount on %s', (symbol, minimumAmount) => {
        const source = mockAccount({ symbol, descriptor: 'source', availableBalance: funded });
        const destination = mockAccount({ symbol, descriptor: 'destination', empty: true });

        expect(checkMove({ source, destination, contractAddress: undefined })).toEqual({
            status: 'ok',
            warnings: ['first-move-has-minimum'],
            minimumAmount,
        });
        expect(
            checkMove({ source, destination, contractAddress: undefined, amount: '0.0000001' }),
        ).toEqual({ status: 'blocked', reason: 'below-minimum-first-amount', minimumAmount });
    });

    it('asks for no minimum once the destination exists on its network', () => {
        const source = mockAccount({ symbol: XLM, descriptor: 'source', availableBalance: funded });
        const destination = mockAccount({ symbol: XLM, descriptor: 'destination' });

        expect(
            checkMove({ source, destination, contractAddress: undefined, amount: '0.1' }),
        ).toEqual({ status: 'ok', warnings: [], minimumAmount: undefined });
    });

    it('blocks a Stellar asset the destination has no trustline for', () => {
        const source = mockAccount({
            symbol: XLM,
            descriptor: 'source',
            availableBalance: funded,
            tokens: [mockToken('25')],
        });
        const destination = mockAccount({ symbol: XLM, descriptor: 'destination' });

        expect(checkMove({ source, destination, contractAddress: TOKEN })).toEqual({
            status: 'blocked',
            reason: 'destination-trustline-missing',
        });
    });

    it.each([
        [TRX, 'TRC20' as const],
        [SOL, 'SPL' as const],
    ])('warns that the first token move to an account on %s costs more', (symbol, standard) => {
        const source = mockAccount({
            symbol,
            descriptor: 'source',
            availableBalance: funded,
            tokens: [mockToken('25', standard)],
        });
        const newHolder = mockAccount({ symbol, descriptor: 'destination' });
        const holder = mockAccount({
            symbol,
            descriptor: 'destination',
            tokens: [mockToken('1', standard)],
        });

        expect(checkMove({ source, destination: newHolder, contractAddress: TOKEN })).toEqual({
            status: 'ok',
            warnings: ['first-token-move-costs-more'],
            minimumAmount: undefined,
        });
        expect(checkMove({ source, destination: holder, contractAddress: TOKEN })).toEqual({
            status: 'ok',
            warnings: [],
            minimumAmount: undefined,
        });
    });

    it('warns that a Cardano token takes some ADA along', () => {
        const source = mockAccount({
            symbol: ADA,
            descriptor: 'source',
            availableBalance: funded,
            tokens: [mockToken('25')],
        });
        const destination = mockAccount({ symbol: ADA, descriptor: 'destination' });

        expect(checkMove({ source, destination, contractAddress: TOKEN })).toEqual({
            status: 'ok',
            warnings: ['token-carries-coin'],
            minimumAmount: undefined,
        });
    });

    it('warns that moving bitcoin can spend Ordinals or Runes', () => {
        const source = mockAccount({ symbol: BTC, descriptor: 'source', availableBalance: '5000' });
        const destination = mockAccount({ symbol: BTC, descriptor: 'destination' });

        expect(checkMove({ source, destination, contractAddress: undefined })).toEqual({
            status: 'ok',
            warnings: ['bitcoin-may-carry-inscriptions'],
            minimumAmount: undefined,
        });
    });

    it('warns that a Token-2022 token can charge its own transfer fee', () => {
        const source = mockAccount({
            symbol: SOL,
            descriptor: 'source',
            availableBalance: funded,
            tokens: [mockToken('25', 'SPL-2022')],
        });
        const destination = mockAccount({
            symbol: SOL,
            descriptor: 'destination',
            tokens: [mockToken('1', 'SPL-2022')],
        });

        expect(checkMove({ source, destination, contractAddress: TOKEN })).toEqual({
            status: 'ok',
            warnings: ['token-may-charge-transfer-fee'],
            minimumAmount: undefined,
        });
    });
});
