import { toTokenAddress } from '@suite-common/tokens';
import { type NetworkSymbol, asNetworkSymbol } from '@trezor/network-module-types';
import { BigNumber } from '@trezor/utils';

import { type OwnAddress, type SearchAccount, type SearchAsset } from './globalSearchTypes';
import { findSendToAddressCommands, parseSearchCommands } from './searchCommands';
import { type MultichainAccountId } from '../multichainAccounts/multichainAccountTypes';

const BTC = asNetworkSymbol('btc');
const ETH = asNetworkSymbol('eth');
const BASE = asNetworkSymbol('base');

const MAIN = 'state@device:0/0' as MultichainAccountId;
const SAVINGS = 'state@device:0/1' as MultichainAccountId;
const RAINY_DAY = 'state@device:0/2' as MultichainAccountId;

const USDC_ON_ETHEREUM = toTokenAddress('0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48');
const USDC_ON_BASE = toTokenAddress('0x833589fcd6edb6e08f4c7c32d4f71b54bda02913');

const mockAccount = (multichainAccountId: MultichainAccountId, name: string): SearchAccount => ({
    multichainAccountId,
    name,
    icon: 'wallet',
    colour: '#0F6148',
    fiatValue: new BigNumber(0),
});

const main = mockAccount(MAIN, 'Main');
const savings = mockAccount(SAVINGS, 'Savings');
const rainyDay = mockAccount(RAINY_DAY, 'Rainy day fund');
const accounts = [main, savings, rainyDay];

const toHolder = ({ multichainAccountId, name }: SearchAccount) => ({
    multichainAccountId,
    accountName: name,
});

const bitcoin: SearchAsset = {
    id: 'btc/',
    networkSymbol: BTC,
    contractAddress: undefined,
    name: 'Bitcoin',
    symbol: 'BTC',
    networkName: 'Bitcoin',
    fiatValue: new BigNumber(1000),
    holders: [toHolder(main), toHolder(savings)],
};
const usdcOnEthereum: SearchAsset = {
    id: `eth/${USDC_ON_ETHEREUM}`,
    networkSymbol: ETH,
    contractAddress: USDC_ON_ETHEREUM,
    name: 'USD Coin',
    symbol: 'USDC',
    networkName: 'Ethereum',
    fiatValue: new BigNumber(500),
    holders: [toHolder(main)],
};
const usdcOnBase: SearchAsset = {
    id: `base/${USDC_ON_BASE}`,
    networkSymbol: BASE,
    contractAddress: USDC_ON_BASE,
    name: 'USD Coin',
    symbol: 'USDC',
    networkName: 'Base',
    fiatValue: new BigNumber(100),
    holders: [toHolder(main), toHolder(rainyDay)],
};
const assets = [bitcoin, usdcOnEthereum, usdcOnBase];

const parse = (query: string) => parseSearchCommands({ query, assets, accounts });

describe(parseSearchCommands.name, () => {
    it('reads a send to one of the own accounts as a move', () => {
        expect(parse('send 0.5 btc to savings')).toEqual([
            {
                type: 'move',
                asset: {
                    networkSymbol: BTC,
                    contractAddress: undefined,
                    symbol: 'BTC',
                    networkName: 'Bitcoin',
                },
                amount: '0.5',
                toAccount: { multichainAccountId: SAVINGS, name: 'Savings' },
                // Main is the only other account that holds bitcoin.
                fromAccountId: MAIN,
            },
        ]);
    });

    it('takes an amount written with a comma or with a dot', () => {
        expect(parse('send 0,5 btc to savings')[0]).toMatchObject({ amount: '0.5' });
        expect(parse('send 12.25 btc to savings')[0]).toMatchObject({ amount: '12.25' });
        expect(parse('send 3 btc to savings')[0]).toMatchObject({ amount: '3' });
    });

    it('leaves the amount open when the text names none', () => {
        expect(parse('send btc to savings')[0]).toMatchObject({ type: 'move', amount: undefined });
    });

    it('ignores the letter case of the verb, the symbol and the account', () => {
        expect(parse('SEND 1 Btc TO SAVINGS')).toEqual(parse('send 1 btc to savings'));
    });

    it('finds an account whose name has spaces', () => {
        expect(parse('send 20 usdc to rainy day fund')).toEqual([
            expect.objectContaining({
                type: 'move',
                asset: expect.objectContaining({ networkSymbol: ETH }),
                toAccount: { multichainAccountId: RAINY_DAY, name: 'Rainy day fund' },
                fromAccountId: MAIN,
            }),
            expect.objectContaining({
                type: 'move',
                asset: expect.objectContaining({ networkSymbol: BASE }),
                // On Base the target holds it too, which leaves Main as the only other holder.
                fromAccountId: MAIN,
            }),
        ]);
    });

    it('offers one command per network for a symbol that exists on several', () => {
        const commands = parse('send 50 usdc');

        expect(commands).toHaveLength(2);
        expect(commands).toEqual([
            expect.objectContaining({
                type: 'send',
                amount: '50',
                asset: expect.objectContaining({ networkSymbol: ETH, networkName: 'Ethereum' }),
            }),
            expect.objectContaining({
                type: 'send',
                asset: expect.objectContaining({ networkSymbol: BASE, networkName: 'Base' }),
            }),
        ]);
    });

    it('leaves the source open when several other accounts hold the asset', () => {
        expect(parse('move btc to rainy day fund')[0]).toMatchObject({
            type: 'move',
            fromAccountId: undefined,
        });
    });

    it('reads "move" without a target as a move that asks for the account', () => {
        expect(parse('move 1 btc')).toEqual([
            expect.objectContaining({ type: 'move', toAccount: undefined, amount: '1' }),
        ]);
    });

    it('takes an asset by its name as well as by its symbol', () => {
        expect(parse('send bitcoin')).toEqual([expect.objectContaining({ type: 'send' })]);
    });

    it('gives no command for an asset the wallet does not hold', () => {
        expect(parse('send 5 doge')).toEqual([]);
        expect(parse('send 5 doge to savings')).toEqual([]);
    });

    it('gives no command for a target that is not one of the accounts', () => {
        expect(parse('send 1 btc to grandma')).toEqual([]);
    });

    it('gives no command for a verb alone or for other text', () => {
        expect(parse('send')).toEqual([]);
        expect(parse('receive')).toEqual([]);
        expect(parse('bitcoin')).toEqual([]);
        expect(parse('')).toEqual([]);
    });

    it('reads receive with an asset, an account, or both', () => {
        expect(parse('receive btc')).toEqual([
            {
                type: 'receive',
                asset: expect.objectContaining({ symbol: 'BTC' }),
                account: undefined,
            },
        ]);
        expect(parse('receive in savings')).toEqual([
            {
                type: 'receive',
                asset: undefined,
                account: { multichainAccountId: SAVINGS, name: 'Savings' },
            },
        ]);
        expect(parse('receive usdc in rainy day fund')).toHaveLength(2);
        expect(parse('receive btc in nowhere')).toEqual([]);
    });
});

describe(findSendToAddressCommands.name, () => {
    const EVM_ADDRESS = '0x1111111111111111111111111111111111111111';
    const OWN_EVM_ADDRESS = '0x2222222222222222222222222222222222222222';
    const ownAddresses: OwnAddress[] = [
        { address: OWN_EVM_ADDRESS, multichainAccountId: MAIN, networkSymbol: ETH },
    ];
    const networks = [
        { networkSymbol: BTC, networkName: 'Bitcoin' },
        { networkSymbol: ETH, networkName: 'Ethereum' },
        { networkSymbol: BASE, networkName: 'Base' },
    ];
    const isAddressValid = (networkSymbol: NetworkSymbol, address: string) =>
        networkSymbol === BTC ? address.startsWith('bc1') : /^0x[0-9a-f]{40}$/i.test(address);

    const find = (query: string) =>
        findSendToAddressCommands({ query, ownAddresses, networks, isAddressValid });

    it('offers one send per network the address is valid on', () => {
        expect(find(EVM_ADDRESS)).toEqual([
            {
                type: 'send-to-address',
                networkSymbol: ETH,
                networkName: 'Ethereum',
                address: EVM_ADDRESS,
            },
            {
                type: 'send-to-address',
                networkSymbol: BASE,
                networkName: 'Base',
                address: EVM_ADDRESS,
            },
        ]);
    });

    it('offers nothing for one of the own addresses, whatever its letter case', () => {
        expect(find(OWN_EVM_ADDRESS)).toEqual([]);
        expect(find(OWN_EVM_ADDRESS.toUpperCase().replace('0X', '0x'))).toEqual([]);
    });

    it('offers nothing for text that is no address', () => {
        expect(find('usdc')).toEqual([]);
        expect(find('send 1 btc')).toEqual([]);
        expect(find('')).toEqual([]);
    });
});
