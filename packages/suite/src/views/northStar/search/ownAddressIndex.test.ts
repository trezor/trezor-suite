import { asNetworkSymbol } from '@trezor/network-module-types';

import { type OwnAddress } from './globalSearchTypes';
import { getOwnAddressIndex } from './ownAddressIndex';
import { getMultichainAccountId } from '../multichainAccounts/multichainAccountUtils';

const BTC = asNetworkSymbol('btc');
const ETH = asNetworkSymbol('eth');
const MAIN = getMultichainAccountId('state@device:0', 0);
const SAVINGS = getMultichainAccountId('state@device:0', 1);

const ownAddresses: OwnAddress[] = [
    { address: 'BC1-Main-A', multichainAccountId: MAIN, networkSymbol: BTC },
    { address: 'bc1-main-b', multichainAccountId: MAIN, networkSymbol: BTC },
    { address: '0xMAIN', multichainAccountId: MAIN, networkSymbol: ETH },
    { address: 'bc1-savings', multichainAccountId: SAVINGS, networkSymbol: BTC },
];

describe(getOwnAddressIndex.name, () => {
    it('groups neighbouring addresses of one account and network, lower-cased', () => {
        expect(getOwnAddressIndex(ownAddresses).groups).toEqual([
            {
                multichainAccountId: MAIN,
                networkSymbol: BTC,
                lowerCasedAddresses: ['bc1-main-a', 'bc1-main-b'],
            },
            { multichainAccountId: MAIN, networkSymbol: ETH, lowerCasedAddresses: ['0xmain'] },
            {
                multichainAccountId: SAVINGS,
                networkSymbol: BTC,
                lowerCasedAddresses: ['bc1-savings'],
            },
        ]);
    });

    it('knows every address whatever its case', () => {
        const { lowerCasedAddresses } = getOwnAddressIndex(ownAddresses);

        expect(lowerCasedAddresses.has('0xmain')).toBe(true);
        expect(lowerCasedAddresses.has('bc1-main-a')).toBe(true);
        expect(lowerCasedAddresses.has('bc1-nobody')).toBe(false);
    });

    it('is built once per list of addresses', () => {
        expect(getOwnAddressIndex(ownAddresses)).toBe(getOwnAddressIndex(ownAddresses));
        expect(getOwnAddressIndex([...ownAddresses])).not.toBe(getOwnAddressIndex(ownAddresses));
    });
});
