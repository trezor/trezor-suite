import { stakingAmountSchema } from '@suite-common/earn-staking-common';
import {
    mockComposedStakingStep,
    mockSignedStakingStep,
    mockStakingAccount,
    mockStakingPlan,
    mockStakingStep,
} from '@suite-common/earn-staking-common/mocks';
import type { TrezorBlockchainApi } from '@trezor/blockchain-core';
import { createMockDeps, mock, mockNotExpected } from '@trezor/dependency-injection';
import { asNetworkSymbol } from '@trezor/network-module-types';
import { ok } from '@trezor/type-utils';

import { broadcastSolanaEverstakeNativeStep } from './broadcast';
import { type SolanaKitBlockchainDep, solanaUnsignedTxSchema } from '../../../kits/solana/types';
import type { SolanaStepPayload } from '../types';

const DESCRIPTOR = '4vJ9JU1bJJE96FWSJKvHsmmFADCg4gpZQff4P3bkLKi';

const account = mockStakingAccount({
    symbol: asNetworkSymbol('sol'),
    descriptor: DESCRIPTOR,
    misc: {},
});

const composedStep = mockComposedStakingStep({
    unsignedTx: solanaUnsignedTxSchema.parse({
        fee: { feePerUnit: '150000', feeLimit: '250000' },
        meta: {
            deviceAmountLamports: '1502282880',
            feeLamports: '42500',
            rentLamports: '0',
            feeIncludingRentLamports: '42500',
            hasSplitInstruction: false,
            lastValidBlockHeight: 1_000_000,
            sourceStakeAccounts: [],
        },
    }),
});

const createDeps = () => {
    const blockchain = {
        getInfo: mockNotExpected<TrezorBlockchainApi['getInfo']>('getInfo'),
        estimateFee: mockNotExpected<TrezorBlockchainApi['estimateFee']>('estimateFee'),
        pushTransaction: mock<TrezorBlockchainApi['pushTransaction']>(() =>
            Promise.resolve(ok({ txid: 'solanaTxid' })),
        ),
    };

    return createMockDeps<SolanaKitBlockchainDep>({ getTrezorBlockchain: () => blockchain });
};

const broadcast = (payload: SolanaStepPayload) =>
    broadcastSolanaEverstakeNativeStep(
        {
            account,
            plan: mockStakingPlan({ operation: payload.kind }),
            step: mockStakingStep({ id: payload.kind, kind: payload.kind, payload }),
            transactions: [],
            productInfo: null,
            composedStep,
            feeLevel: 'normal',
            signedStep: mockSignedStakingStep({
                serializedTx: 'signed',
                signedPayload: { lastValidBlockHeight: 1_000_000, signature: 'signature' },
            }),
            isMevProtectionEnabled: true,
        },
        createDeps(),
    );

describe('broadcastSolanaEverstakeNativeStep', () => {
    it('reports a withdrawal as the claim the backend names it', async () => {
        const { txid, pendingTransaction } = await broadcast({
            kind: 'withdraw',
            amount: stakingAmountSchema.parse('1500000000'),
        });

        expect(txid).toBe('solanaTxid');
        expect(pendingTransaction).toMatchObject({
            internalTransfers: [{ type: 'recv', to: DESCRIPTOR, amount: '1502282880' }],
            solanaSpecific: { stakeOperation: { type: 'claim', amount: '1502282880' } },
        });
    });

    it.each(['stake', 'unstake'] as const)('reports a %s under its own name', async kind => {
        const { pendingTransaction } = await broadcast({
            kind,
            amount: stakingAmountSchema.parse('1000000000'),
        });

        expect(pendingTransaction).toMatchObject({
            solanaSpecific: { stakeOperation: { type: kind } },
        });
    });
});
