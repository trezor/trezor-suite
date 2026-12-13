import { stakingAmountSchema } from '@suite-common/earn-staking-common';
import { mockStakingAccount } from '@suite-common/earn-staking-common/mocks';
import { mock } from '@trezor/dependency-injection';
import { asNetworkSymbol } from '@trezor/network-module-types';
import type { Connection, PrepareStakeSolTxResponse } from '@trezor/network-solana/types';

import { createSolanaStepBuild, lamportsToSol } from './build';
import type { SolanaRuntime } from '../../../kits/solana/types';

const DESCRIPTOR = '4vJ9JU1bJJE96FWSJKvHsmmFADCg4gpZQff4P3bkLKi';
const VALIDATOR = '9QU2QSxhb24FUX3Tu2FpczXjpK3VYrvRudywSZaM29mF';
const OTHER_VALIDATOR = 'GkqYQysEGmuL6V2AJoNnWZUz2ZBGWhzQXsJiXm2CLKAN';
const VOTE_ACCOUNTS = [VALIDATOR, OTHER_VALIDATOR];
const SOURCE = '111';

const account = mockStakingAccount({
    symbol: asNetworkSymbol('sol'),
    descriptor: DESCRIPTOR,
    misc: {},
});

const estimatedFee = { feePerUnit: '150000', feeLimit: '250000' };

const built: PrepareStakeSolTxResponse = {
    success: false,
    errorCode: 'UNKNOWN',
    errorMessage: 'not built here',
};

// The runtime's RPC client is a generic proxy no object literal can satisfy, so the connection
// and the runtime are stand-ins asserted into their types; only the prepare calls are checked.
const connection = { kind: 'connection' } as unknown as Connection;

const createRuntime = () => {
    const runtime = {
        address: (value: string) => `address(${value})`,
        prepareStakeSolTx: mock<SolanaRuntime['prepareStakeSolTx']>(() => Promise.resolve(built)),
        prepareUnstakeSolTx: mock<SolanaRuntime['prepareUnstakeSolTx']>(() =>
            Promise.resolve(built),
        ),
        prepareClaimSolTx: mock<SolanaRuntime['prepareClaimSolTx']>(() => Promise.resolve(built)),
    };

    return { runtime: runtime as unknown as SolanaRuntime, prepare: runtime };
};

describe('lamportsToSol', () => {
    it.each([
        { lamports: '1000000000', sol: '1' },
        { lamports: '1500000000', sol: '1.5' },
        { lamports: '1', sol: '0.000000001' },
    ])('converts $lamports lamports to $sol SOL', ({ lamports, sol }) => {
        expect(lamportsToSol(stakingAmountSchema.parse(lamports))).toBe(sol);
    });
});

describe('createSolanaStepBuild', () => {
    it('builds a stake to the validator with the SDK source', async () => {
        const { runtime, prepare } = createRuntime();
        const build = createSolanaStepBuild({
            account,
            payload: { kind: 'stake', amount: stakingAmountSchema.parse('1000000000') },
            voteAccount: VALIDATOR,
            voteAccounts: VOTE_ACCOUNTS,
            sdkSource: SOURCE,
        });

        await expect(build({ runtime, connection, estimatedFee })).resolves.toBe(built);

        expect(prepare.prepareStakeSolTx).toHaveBeenCalledWith({
            from: DESCRIPTOR,
            amount: '1',
            connection,
            validator: `address(${VALIDATOR})`,
            estimatedFee,
            source: SOURCE,
        });
    });

    it('builds an unstake from the vote accounts of the product with the SDK source', async () => {
        const { runtime, prepare } = createRuntime();
        const build = createSolanaStepBuild({
            account,
            payload: { kind: 'unstake', amount: stakingAmountSchema.parse('2000000000') },
            voteAccount: VALIDATOR,
            voteAccounts: VOTE_ACCOUNTS,
            sdkSource: SOURCE,
        });

        await build({ runtime, connection });

        expect(prepare.prepareUnstakeSolTx).toHaveBeenCalledWith({
            from: DESCRIPTOR,
            amount: '2',
            connection,
            validator: `address(${VALIDATOR})`,
            estimatedFee: undefined,
            source: SOURCE,
            voteAccounts: VOTE_ACCOUNTS,
        });
    });

    it('builds a withdrawal of every claimable stake account of the product', async () => {
        const { runtime, prepare } = createRuntime();
        const build = createSolanaStepBuild({
            account,
            payload: { kind: 'withdraw', amount: stakingAmountSchema.parse('1500000000') },
            voteAccount: VALIDATOR,
            voteAccounts: VOTE_ACCOUNTS,
            sdkSource: SOURCE,
        });

        await build({ runtime, connection, estimatedFee });

        expect(prepare.prepareClaimSolTx).toHaveBeenCalledWith({
            from: DESCRIPTOR,
            connection,
            estimatedFee,
            voteAccounts: VOTE_ACCOUNTS,
        });
    });
});
