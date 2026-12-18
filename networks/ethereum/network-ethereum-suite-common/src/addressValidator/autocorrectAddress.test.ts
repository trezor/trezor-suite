import type { AddressCorrection } from '@trezor/network-module-suite-common-types';

import { autocorrectAddress } from './ethereumAddressValidator';

type AutocorrectAddressCase = {
    description: string;
    address: string;
    expected: AddressCorrection;
};

const autocorrectAddressCases: AutocorrectAddressCase[] = [
    {
        description: 'lowercases the 0X prefix of an ETH address',
        address: '0X0662CDB446FB08D2891D15351AC436181AF2D730',
        expected: { address: '0x0662CDB446FB08D2891D15351AC436181AF2D730', type: 'hexPrefix' },
    },
    {
        description: 'returns a valid ETH address with the 0x prefix unchanged',
        address: '0x0662CDB446FB08D2891D15351AC436181AF2D730',
        expected: { address: '0x0662CDB446FB08D2891D15351AC436181AF2D730', type: 'unchanged' },
    },
    {
        description: 'returns an invalid hex address with the 0X prefix unchanged',
        address: '0X0662CDB446FB08D2891D15351AC436181AF2D7',
        expected: { address: '0X0662CDB446FB08D2891D15351AC436181AF2D7', type: 'unchanged' },
    },
];

describe('autocorrectAddress', () => {
    it.each(autocorrectAddressCases)('$description', ({ address, expected }) => {
        expect(autocorrectAddress('eth', address)).toEqual(expected);
    });
});
