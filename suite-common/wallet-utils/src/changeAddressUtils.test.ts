import { type Account } from '@suite-common/wallet-types';

import { isChangeAddress, isChangeOutput, partitionChangeOutputs } from './changeAddressUtils';

const RECEIVE_ADDRESS = 'bc1qrk4w7l2m3p8s0zjh6u9fd5x2ne7cq4ty8gva3k';
const CHANGE_ADDRESS = 'bc1q8m2c5h7x0w3k9fz4lq6dn2s8vr5ea7tj3gyk0u';
const SECOND_CHANGE_ADDRESS = 'bc1qa6v9s2kd4x7m0hz3wn5lq8fj2ce6rt9py4gu1e';
const EXTERNAL_ADDRESS = 'bc1qxy2kgdygjrsqtzq2n0yrf2493p83kkfjhx0wlh';

const getAddress = (address: string, path: string) => ({
    address,
    path,
    transfers: 1,
    balance: '0',
    sent: '0',
    received: '0',
});

const accountAddresses: Account['addresses'] = {
    used: [getAddress(RECEIVE_ADDRESS, "m/84'/0'/0'/0/0")],
    unused: [],
    change: [
        getAddress(CHANGE_ADDRESS, "m/84'/0'/0'/1/0"),
        getAddress(SECOND_CHANGE_ADDRESS, "m/84'/0'/0'/1/1"),
    ],
};

describe(isChangeAddress.name, () => {
    it('recognizes an address of the change chain only', () => {
        expect(isChangeAddress(accountAddresses, CHANGE_ADDRESS)).toBe(true);
        expect(isChangeAddress(accountAddresses, RECEIVE_ADDRESS)).toBe(false);
        expect(isChangeAddress(accountAddresses, EXTERNAL_ADDRESS)).toBe(false);
        expect(isChangeAddress(accountAddresses, undefined)).toBe(false);
    });

    it('finds no change in an account with a single address', () => {
        expect(isChangeAddress(undefined, CHANGE_ADDRESS)).toBe(false);
    });
});

describe(isChangeOutput.name, () => {
    it('recognizes an output that pays to the change chain', () => {
        expect(isChangeOutput(accountAddresses, { addresses: [CHANGE_ADDRESS] })).toBe(true);
        expect(isChangeOutput(accountAddresses, { addresses: [RECEIVE_ADDRESS] })).toBe(false);
        expect(isChangeOutput(accountAddresses, {})).toBe(false);
    });
});

describe(partitionChangeOutputs.name, () => {
    it('keeps the output order within the outputs that are change and those that are not', () => {
        const outputs = [
            { n: 0, addresses: [SECOND_CHANGE_ADDRESS] },
            { n: 1, addresses: [EXTERNAL_ADDRESS] },
            { n: 2, addresses: [CHANGE_ADDRESS] },
            { n: 3, addresses: [RECEIVE_ADDRESS] },
        ];

        expect(partitionChangeOutputs({ accountAddresses, outputs })).toEqual({
            nonChangeOutputs: [outputs[1], outputs[3]],
            changeOutputs: [outputs[0], outputs[2]],
        });
    });

    it('treats every output of an account with a single address as not change', () => {
        const outputs = [{ n: 0, addresses: [CHANGE_ADDRESS] }];

        expect(partitionChangeOutputs({ accountAddresses: undefined, outputs })).toEqual({
            nonChangeOutputs: outputs,
            changeOutputs: [],
        });
    });
});
