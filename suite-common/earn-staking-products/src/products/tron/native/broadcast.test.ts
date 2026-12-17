import {
    STAKING_PRODUCT_ERROR_CODES,
    StakingAdapterError,
    type StakingStep,
    stakingAmountSchema,
} from '@suite-common/earn-staking-common';
import {
    mockComposedStakingStep,
    mockSignedStakingStep,
    mockStakingAccount,
    mockStakingErrorReporter,
    mockStakingFinalFeeLevel,
    mockStakingPlan,
} from '@suite-common/earn-staking-common/mocks';
import { MOCK_TRON_LUGANODES_SR, MOCK_TRON_P2P_ORG_SR } from '@suite-common/wallet-types/mocks';
import type { TrezorBlockchainApi } from '@trezor/blockchain-core';
import { createMockDeps, mock, mockNotExpected } from '@trezor/dependency-injection';
import { asNetworkSymbol } from '@trezor/network-module-types';
import {
    buildFreezeBalanceV2Contract,
    buildUnfreezeBalanceV2Contract,
    buildVoteWitnessContract,
    buildWithdrawBalanceContract,
    buildWithdrawExpireUnfreezeContract,
} from '@trezor/network-tron-suite-common';
import { err, ok } from '@trezor/type-utils';

import { type BroadcastTronNativeStepDeps, createBroadcastTronNativeStep } from './broadcast';
import { type TronStepPayload } from './types';
import { tronUnsignedTxSchema } from '../../../kits/tron/types';

const DESCRIPTOR = 'TWcuc2Mg9Hu3iLTfhCF1AMZdfyDVrEKg9k';
const OWNER_HEX = '41e283ccc086558e9b226ae19e58455ea455303cb3';
const LUGANODES_HEX = '414ce8225c8ea6c8e1e0a483132211610c765fc6df';
const P2P_HEX = '414e4e68d51df137837ffda057af5efc587e01aac0';
const TXID = 'd28132bf655fb2f82f70d1d3a946cf994f40c4d129ac634dc2cef422b77678ff';
const OTHER_TXID = 'b'.repeat(64);

const account = mockStakingAccount({
    symbol: asNetworkSymbol('trx'),
    descriptor: DESCRIPTOR,
    path: "m/44'/195'/0'/0/0",
    misc: {},
});

type PushTransaction = TrezorBlockchainApi['pushTransaction'];
type ReportTronVoteTxid = BroadcastTronNativeStepDeps['reportTronVoteTxid'];

const EARN_API_SOURCE = 'https://earn.example/staking/v1';

const reportFailure = (): ReturnType<ReportTronVoteTxid> =>
    Promise.resolve({ success: false, source: EARN_API_SOURCE });

type CreateDepsParams = {
    pushTransaction?: PushTransaction;
    reportTronVoteTxid?: ReportTronVoteTxid;
};

const createDeps = ({
    pushTransaction = () => Promise.resolve(ok({ txid: TXID })),
    reportTronVoteTxid = () => Promise.resolve({ success: true }),
}: CreateDepsParams = {}) => {
    const blockchain = {
        getInfo: mockNotExpected<TrezorBlockchainApi['getInfo']>('getInfo'),
        pushTransaction: mock<PushTransaction>(pushTransaction),
    };
    const errorReporter = mockStakingErrorReporter();

    return {
        ...createMockDeps<BroadcastTronNativeStepDeps>({
            getTrezorBlockchain: () => blockchain,
            reportTronVoteTxid: mock<ReportTronVoteTxid>(reportTronVoteTxid),
            errorReporter,
        }),
        blockchain,
        errorReporter,
    };
};

type BroadcastParams = {
    payload: TronStepPayload;
    contract: unknown;
    outputAmount?: string;
};

const broadcast = (
    { payload, contract, outputAmount = '0' }: BroadcastParams,
    deps = createDeps(),
    broadcastStep = createBroadcastTronNativeStep(deps),
) => {
    const step: StakingStep = {
        id: payload.kind,
        kind: payload.kind,
        awaitConfirmation: false,
        review: 'app-and-device',
        payload,
    };

    return broadcastStep({
        account,
        plan: mockStakingPlan({ steps: [step] }),
        step,
        transactions: [],
        productInfo: null,
        composedStep: mockComposedStakingStep({
            feeLevels: {
                normal: mockStakingFinalFeeLevel({
                    fee: stakingAmountSchema.parse('0'),
                    totalSpent: stakingAmountSchema.parse('0'),
                }),
            },
            outputs: [{ address: DESCRIPTOR, amount: stakingAmountSchema.parse(outputAmount) }],
            unsignedTx: tronUnsignedTxSchema.parse({ contract, bandwidth: 282 }),
        }),
        feeLevel: 'normal',
        signedStep: mockSignedStakingStep({
            serializedTx: '0a02signed',
            details: { kind: 'tron', txid: TXID },
        }),
        isMevProtectionEnabled: true,
    });
};

const freeze: BroadcastParams = {
    payload: {
        kind: 'freeze',
        amount: stakingAmountSchema.parse('100000000'),
        resource: 'bandwidth',
    },
    contract: buildFreezeBalanceV2Contract({
        ownerHex: OWNER_HEX,
        balance: 100_000_000,
        resourceType: 'bandwidth',
    }),
};

const vote: BroadcastParams = {
    payload: { kind: 'vote', votes: null },
    contract: buildVoteWitnessContract({
        ownerHex: OWNER_HEX,
        votes: [{ addressHex: LUGANODES_HEX, count: 600 }],
    }),
};

const VOTE_TAGS = { 'error.kind': 'vote', 'network.symbol': 'trx' };

describe('createBroadcastTronNativeStep', () => {
    it.each([
        [
            'a freeze',
            {
                payload: {
                    kind: 'freeze',
                    amount: stakingAmountSchema.parse('100000000'),
                    resource: 'bandwidth',
                },
                contract: buildFreezeBalanceV2Contract({
                    ownerHex: OWNER_HEX,
                    balance: 100_000_000,
                    resourceType: 'bandwidth',
                }),
            },
            {
                targets: [{ n: 0, addresses: [DESCRIPTOR], isAddress: true, amount: '100000000' }],
                tronSpecific: {
                    contractType: 'FreezeBalanceV2Contract',
                    operation: 'freeze',
                    resource: 'BANDWIDTH',
                    stakeAmount: '100000000',
                    bandwidthUsage: '282',
                },
            },
        ],
        [
            'an unstake',
            {
                payload: {
                    kind: 'unstake',
                    amount: stakingAmountSchema.parse('500000000'),
                    resource: 'energy',
                },
                contract: buildUnfreezeBalanceV2Contract({
                    ownerHex: OWNER_HEX,
                    balance: 500_000_000,
                    resourceType: 'energy',
                }),
            },
            {
                targets: [{ n: 0, addresses: [DESCRIPTOR], isAddress: true, amount: '500000000' }],
                tronSpecific: {
                    contractType: 'UnfreezeBalanceV2Contract',
                    operation: 'unstake',
                    resource: 'ENERGY',
                    unstakeAmount: '500000000',
                    bandwidthUsage: '282',
                },
            },
        ],
        [
            'a vote',
            {
                payload: { kind: 'vote', votes: null },
                contract: buildVoteWitnessContract({
                    ownerHex: OWNER_HEX,
                    votes: [
                        { addressHex: LUGANODES_HEX, count: 600 },
                        { addressHex: P2P_HEX, count: 400 },
                    ],
                }),
            },
            {
                targets: [
                    {
                        n: 0,
                        addresses: [MOCK_TRON_LUGANODES_SR, MOCK_TRON_P2P_ORG_SR],
                        isAddress: true,
                        amount: '0',
                    },
                ],
                tronSpecific: {
                    contractType: 'VoteWitnessContract',
                    operation: 'vote',
                    votes: [
                        { address: MOCK_TRON_LUGANODES_SR, count: '600' },
                        { address: MOCK_TRON_P2P_ORG_SR, count: '400' },
                    ],
                    bandwidthUsage: '282',
                },
            },
        ],
        [
            'a withdrawal',
            {
                payload: { kind: 'withdraw' },
                contract: buildWithdrawExpireUnfreezeContract({ ownerHex: OWNER_HEX }),
                outputAmount: '300000000',
            },
            {
                targets: [{ n: 0, addresses: [DESCRIPTOR], isAddress: true, amount: '300000000' }],
                tronSpecific: {
                    contractType: 'WithdrawExpireUnfreezeContract',
                    operation: 'withdraw',
                    bandwidthUsage: '282',
                },
            },
        ],
        [
            'a claim',
            {
                payload: { kind: 'claim' },
                contract: buildWithdrawBalanceContract({ ownerHex: OWNER_HEX }),
                outputAmount: '1500000',
            },
            {
                targets: [{ n: 0, addresses: [DESCRIPTOR], isAddress: true, amount: '1500000' }],
                tronSpecific: {
                    contractType: 'WithdrawBalanceContract',
                    operation: 'claim',
                    bandwidthUsage: '282',
                },
            },
        ],
    ] satisfies [string, BroadcastParams, unknown][])(
        'names the placeholder of %s as the legacy submit did',
        async (_name, params, placeholder) => {
            await expect(broadcast(params)).resolves.toMatchObject({
                txid: TXID,
                pendingTransaction: { type: 'self', amount: '0', ...placeholder },
            });
        },
    );

    it('reports the signed txid of a vote to the Earn API before the push', async () => {
        const deps = createDeps();
        const order: string[] = [];
        deps.reportTronVoteTxid.mockImplementation(() => {
            order.push('report');

            return Promise.resolve({ success: true });
        });
        deps.blockchain.pushTransaction.mockImplementation(() => {
            order.push('push');

            return Promise.resolve(ok({ txid: TXID }));
        });

        await expect(broadcast(vote, deps)).resolves.toMatchObject({ txid: TXID });
        expect(deps.reportTronVoteTxid).toHaveBeenCalledWith(TXID);
        expect(order).toEqual(['report', 'push']);
        expect(deps.errorReporter.captureException).not.toHaveBeenCalled();
    });

    it('reports nothing for a step that is no vote', async () => {
        const deps = createDeps();

        await broadcast(freeze, deps);

        expect(deps.reportTronVoteTxid).not.toHaveBeenCalled();
    });

    it('pushes nothing when the report fails, and tells Sentry with the legacy tags alone', async () => {
        const deps = createDeps({
            pushTransaction: mockNotExpected<PushTransaction>('pushTransaction'),
            reportTronVoteTxid: reportFailure,
        });

        await expect(broadcast(vote, deps)).rejects.toThrow(
            new StakingAdapterError(STAKING_PRODUCT_ERROR_CODES.reportFailed),
        );
        expect(deps.errorReporter.captureException).toHaveBeenCalledWith(
            'Failed to report Tron staking txid to the Earn API.',
            {
                tags: {
                    'error.code': 'tron_staking_txid_report_failed',
                    'error.source': EARN_API_SOURCE,
                    'error.kind': 'vote',
                },
            },
        );
    });

    it('tells Sentry when the push fails after the report, and fails with the push code', async () => {
        const deps = createDeps({
            pushTransaction: () =>
                Promise.resolve(err({ code: 'Failure_UnknownCode', message: 'rejected' })),
        });

        await expect(broadcast(vote, deps)).rejects.toThrow(
            new StakingAdapterError('Failure_UnknownCode'),
        );
        expect(deps.errorReporter.captureException).toHaveBeenCalledWith(
            'TRON vote broadcast failed after successful txid report.',
            { tags: { 'error.code': 'tron_staking_broadcast_failed_after_report', ...VOTE_TAGS } },
        );
    });

    it('reports a vote once: the same bytes pushed again after a lost reply need no second report', async () => {
        const deps = createDeps({
            pushTransaction: () => Promise.reject(new Error('timeout')),
        });
        const broadcastStep = createBroadcastTronNativeStep(deps);

        await expect(broadcast(vote, deps, broadcastStep)).rejects.toThrow('timeout');
        expect(deps.errorReporter.captureException).toHaveBeenCalledWith(
            'TRON vote broadcast failed after successful txid report.',
            expect.anything(),
        );

        // The Earn API is down for the retry, which must not stop the push it already attributed.
        deps.reportTronVoteTxid.mockImplementation(reportFailure);
        deps.blockchain.pushTransaction.mockImplementation(() =>
            Promise.resolve(ok({ txid: TXID })),
        );

        await expect(broadcast(vote, deps, broadcastStep)).resolves.toMatchObject({ txid: TXID });
        expect(deps.reportTronVoteTxid).toHaveBeenCalledTimes(1);
        expect(deps.blockchain.pushTransaction).toHaveBeenCalledTimes(2);
        // Nothing new for Sentry: the one report is the failed push's.
        expect(deps.errorReporter.captureException).toHaveBeenCalledTimes(1);
    });

    it('remembers a report per signed transaction, not per step', async () => {
        const deps = createDeps({ reportTronVoteTxid: reportFailure });
        const broadcastStep = createBroadcastTronNativeStep(deps);

        // A vote signed again carries another txid, which the Earn API has not seen.
        await expect(broadcast(vote, deps, broadcastStep)).rejects.toThrow(
            new StakingAdapterError(STAKING_PRODUCT_ERROR_CODES.reportFailed),
        );
        expect(deps.blockchain.pushTransaction).not.toHaveBeenCalled();
    });

    it('completes a retried vote the node already holds, with nothing for Sentry', async () => {
        const deps = createDeps({
            pushTransaction: () =>
                Promise.resolve(
                    err({
                        code: 'Failure_UnknownCode',
                        message: 'Tron broadcasthex failed: DUP_TRANSACTION_ERROR Dup transaction.',
                    }),
                ),
        });

        await expect(broadcast(vote, deps)).resolves.toMatchObject({ txid: TXID });
        expect(deps.errorReporter.captureException).not.toHaveBeenCalled();
    });

    it('tells Sentry at the fatal level when the node answers another txid than the one reported', async () => {
        const deps = createDeps({
            pushTransaction: () => Promise.resolve(ok({ txid: OTHER_TXID })),
        });

        // The step goes on under the signed txid, which the Earn API attributes the vote by.
        await expect(broadcast(vote, deps)).resolves.toMatchObject({ txid: TXID });
        expect(deps.errorReporter.captureException).toHaveBeenCalledWith(
            'TRON vote broadcast txid differs from the reported signed txid.',
            {
                tags: { 'error.code': 'tron_staking_broadcast_txid_mismatch', ...VOTE_TAGS },
                level: 'fatal',
            },
        );
    });

    it('stays quiet about another txid for a step it did not report', async () => {
        const deps = createDeps({
            pushTransaction: () => Promise.resolve(ok({ txid: OTHER_TXID })),
        });

        await broadcast(freeze, deps);

        expect(deps.errorReporter.captureException).not.toHaveBeenCalled();
    });
});
