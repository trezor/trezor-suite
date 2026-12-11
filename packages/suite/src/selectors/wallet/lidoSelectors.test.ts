import { mockStakingSession, mockStakingSessionStep } from '@suite-common/earn-staking/mocks';
import {
    mockComposedStakingStep,
    mockSignedStakingStep,
} from '@suite-common/earn-staking-common/mocks';
import { testMocks } from '@suite-common/test-utils';
import { getEvmTransactionHash } from '@trezor/network-ethereum-suite-common';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { getLidoStepTracking } from './lidoSelectors';

const base = mockStakingSessionStep({ awaitConfirmation: true });
const kind = 'stake';

describe('following a Lido transaction', () => {
    it('does not apply an earlier session result to a new pending stake', () => {
        const session = mockStakingSession({
            steps: [{ ...base, status: 'done', txid: 'previous' }],
        });
        const broadcast = { txid: 'new' };

        expect(
            getLidoStepTracking({ session, kind, transactions: [], broadcast }).trackedStep,
        ).toBeNull();
    });

    it('recognizes only our mined replacement when the original has left the history', () => {
        const session = mockStakingSession({
            steps: [{ ...base, status: 'awaiting', txid: 'original', nonce: 0, replacements: [] }],
        });
        const foreign = testMocks.getWalletTransaction({
            txid: 'foreign',
            symbol: asNetworkSymbol('eth'),
            ethereumSpecific: { nonce: 0, status: 1, gasLimit: 21_000 },
        });
        const replacement = {
            ...foreign,
            txid: 'replacement',
            details: { ...foreign.details, vin: [{ n: 0, isAddress: true, isAccountOwned: true }] },
        };
        const params = { session, kind, broadcast: null } as const;

        expect(
            getLidoStepTracking({
                ...params,
                transactions: [foreign, { ...replacement, blockHeight: -1 }],
            }).replacement,
        ).toBeUndefined();
        expect(
            getLidoStepTracking({
                ...params,
                transactions: [foreign, replacement],
            }).replacement,
        ).toBe(replacement);
    });

    it('recovers a lost broadcast response only for the exact signed transaction', () => {
        const signed = mockSignedStakingStep({ details: { kind: 'ethereum', nonce: '0' } });
        const session = mockStakingSession({
            steps: [
                {
                    ...base,
                    status: 'signed',
                    signed,
                    details: signed.details,
                    error: { kind: 'broadcast-failed', code: null },
                    attemptId: 'attempt',
                    feeLevel: 'normal',
                    signingStartedAt: 0,
                    expiresAt: null,
                    composed: mockComposedStakingStep(),
                    quoteId: 'quote',
                    stepOptions: {},
                    inputsKey: null,
                },
            ],
        });
        const transaction = testMocks.getWalletTransaction({
            txid: getEvmTransactionHash(signed.serializedTx),
        });
        const params = { session, kind, broadcast: null } as const;

        expect(
            getLidoStepTracking({
                ...params,
                transactions: [{ ...transaction, txid: 'other' }],
            }).recovered,
        ).toBeUndefined();
        expect(getLidoStepTracking({ ...params, transactions: [transaction] }).recovered).toBe(
            transaction,
        );
    });
});
