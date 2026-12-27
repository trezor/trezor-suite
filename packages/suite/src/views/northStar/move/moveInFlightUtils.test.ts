import { type TokenAddress } from '@suite-common/tokens';
import { type AccountKey } from '@suite-common/wallet-types';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { type MoveInFlightStart, isMoveUnderReview, isSameAddress } from './moveInFlightUtils';
import { type MultichainAccountId } from '../multichainAccounts/multichainAccountTypes';

const TOKEN = '0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48' as TokenAddress;
// Public test vectors: the all-"abandon" mnemonic's first Ethereum and Bitcoin addresses.
const EVM_ADDRESS = '0x9858EfFD232B4033E47d90003D41EC34EcaEda94';
const BTC_ADDRESS = 'bc1qcr8te4kr609gcawutmrza0j4xv80jy8z306fyu';

const move: MoveInFlightStart = {
    toAccountId: 'state/1' as MultichainAccountId,
    sourceAccountKey: 'source-eth-state' as AccountKey,
    destinationAddress: EVM_ADDRESS,
    networkSymbol: asNetworkSymbol('eth'),
    contractAddress: undefined,
};

const payment = { type: 'payment', address: EVM_ADDRESS, token: null } as const;

describe('isSameAddress', () => {
    it('ignores letter case for EVM addresses only', () => {
        expect(isSameAddress(EVM_ADDRESS, EVM_ADDRESS.toLowerCase())).toBe(true);
        expect(isSameAddress(BTC_ADDRESS, BTC_ADDRESS.toUpperCase())).toBe(false);
        expect(isSameAddress(BTC_ADDRESS, BTC_ADDRESS)).toBe(true);
    });
});

describe('isMoveUnderReview', () => {
    it('accepts one payment to the destination', () => {
        expect(isMoveUnderReview({ move, outputs: [payment] })).toBe(true);
    });

    it('rejects an address the user changed in the form', () => {
        expect(isMoveUnderReview({ move, outputs: [{ ...payment, address: BTC_ADDRESS }] })).toBe(
            false,
        );
    });

    it('compares the address a name resolved to', () => {
        expect(
            isMoveUnderReview({
                move,
                outputs: [{ ...payment, address: 'name.eth', resolvedAddress: EVM_ADDRESS }],
            }),
        ).toBe(true);
    });

    it('rejects a transaction with more than one output', () => {
        expect(isMoveUnderReview({ move, outputs: [payment, payment] })).toBe(false);
        expect(isMoveUnderReview({ move, outputs: [] })).toBe(false);
    });

    it('rejects another asset than the one being moved', () => {
        expect(isMoveUnderReview({ move, outputs: [{ ...payment, token: TOKEN }] })).toBe(false);
        expect(
            isMoveUnderReview({
                move: { ...move, contractAddress: TOKEN },
                outputs: [{ ...payment, token: TOKEN.toLowerCase() }],
            }),
        ).toBe(true);
    });
});
