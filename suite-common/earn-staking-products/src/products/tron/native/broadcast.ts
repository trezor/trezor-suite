import type { ReportTronVoteTxid } from '@suite-common/earn-staking-api';
import {
    STAKING_PRODUCT_ERROR_CODES,
    StakingAdapterError,
    type StakingAmount,
    type StakingErrorReporterDep,
    type StakingProductAdapter,
    type TronResource,
} from '@suite-common/earn-staking-common';
import { tronHexToAddress } from '@trezor/network-tron/utils';
import { exhaustive } from '@trezor/type-utils';

import { type TronStepPayload, parseTronStepPayload } from './types';
import {
    type BroadcastTronContractParams,
    broadcastTronContract,
} from '../../../kits/tron/broadcast';
import {
    type TronKitBlockchainDep,
    type TronStakingTransactionSpecific,
    type TronUnsignedTx,
    getTronSignedTxid,
    parseTronUnsignedTx,
} from '../../../kits/tron/types';
import { ZERO_STAKING_AMOUNT } from '../../../utils/stakingAmounts';

export type TronVoteReportDeps = StakingErrorReporterDep & {
    reportTronVoteTxid: ReportTronVoteTxid;
};

export type BroadcastTronNativeStepDeps = TronKitBlockchainDep & TronVoteReportDeps;

type TronPendingTransactionInputs = Pick<BroadcastTronContractParams, 'target' | 'tronSpecific'>;

const toTronSpecificResource = (resource: TronResource): string =>
    resource === 'energy' ? 'ENERGY' : 'BANDWIDTH';

type GetPendingTransactionInputsParams = {
    payload: TronStepPayload;
    unsignedTx: TronUnsignedTx;
    descriptor: string;
    composedAmount: StakingAmount | undefined;
};

const getPendingTransactionInputs = ({
    payload,
    unsignedTx,
    descriptor,
    composedAmount,
}: GetPendingTransactionInputsParams): TronPendingTransactionInputs => {
    const accountTarget = (amount: StakingAmount) => ({ addresses: [descriptor], amount });

    // What the backend reports of every staking transaction: the contract and the operation it is.
    const base: TronStakingTransactionSpecific = {
        contractType: unsignedTx.contract.type,
        operation: payload.kind,
    };

    switch (payload.kind) {
        case 'freeze':
            return {
                target: accountTarget(payload.amount),
                tronSpecific: {
                    ...base,
                    resource: toTronSpecificResource(payload.resource),
                    stakeAmount: payload.amount,
                },
            };
        case 'unstake':
            return {
                target: accountTarget(payload.amount),
                tronSpecific: {
                    ...base,
                    resource: toTronSpecificResource(payload.resource),
                    unstakeAmount: payload.amount,
                },
            };
        case 'vote': {
            const { contract } = unsignedTx;

            if (contract.type !== 'VoteWitnessContract') {
                throw new StakingAdapterError(STAKING_PRODUCT_ERROR_CODES.composedStepStale);
            }

            const votes = contract.parameter.value.votes.map(({ address, count }) => {
                const voted = tronHexToAddress(address);

                if (voted === null) {
                    throw new StakingAdapterError(STAKING_PRODUCT_ERROR_CODES.invalidAddress);
                }

                return { address: voted, count: String(count) };
            });

            return {
                target: {
                    addresses: votes.map(({ address }) => address),
                    amount: ZERO_STAKING_AMOUNT,
                },
                tronSpecific: { ...base, votes },
            };
        }
        case 'withdraw':
        case 'claim':
            return {
                target: accountTarget(composedAmount ?? ZERO_STAKING_AMOUNT),
                tronSpecific: base,
            };
        default:
            return exhaustive(payload);
    }
};

// The vote's txid reaches the Earn API before the push, so the provider can attribute the vote;
// a report that fails stops the push, and what goes wrong after it is reported with the legacy
// tags, never with an upstream message.
export type BroadcastTronNativeStep = StakingProductAdapter['broadcastStep'];

export const createBroadcastTronNativeStep = (
    deps: BroadcastTronNativeStepDeps,
): BroadcastTronNativeStep => {
    const reportedTxids = new Set<string>();

    const reportVote = async (txid: string): Promise<void> => {
        if (reportedTxids.has(txid)) return;

        const report = await deps.reportTronVoteTxid(txid);

        if (!report.success) {
            deps.errorReporter.captureException(
                'Failed to report Tron staking txid to the Earn API.',
                {
                    tags: {
                        'error.code': 'tron_staking_txid_report_failed',
                        'error.source': report.source,
                        'error.kind': 'vote',
                    },
                },
            );

            throw new StakingAdapterError(STAKING_PRODUCT_ERROR_CODES.reportFailed);
        }

        reportedTxids.add(txid);
    };

    return async ({
        account,
        step,
        composedStep,
        feeLevel,
        signedStep,
        transactions,
        isMevProtectionEnabled,
    }) => {
        const payload = parseTronStepPayload(step);

        const inputs = getPendingTransactionInputs({
            payload,
            unsignedTx: parseTronUnsignedTx(composedStep.unsignedTx),
            descriptor: account.descriptor,
            composedAmount: composedStep.outputs[0]?.amount,
        });

        const voteTags = { 'error.kind': 'vote', 'network.symbol': account.symbol };

        const isReported = () =>
            payload.kind === 'vote' && reportedTxids.has(getTronSignedTxid(signedStep));

        const reportTxidMismatch = () => {
            if (!isReported()) return;

            deps.errorReporter.captureException(
                'TRON vote broadcast txid differs from the reported signed txid.',
                {
                    tags: { 'error.code': 'tron_staking_broadcast_txid_mismatch', ...voteTags },
                    level: 'fatal',
                },
            );
        };

        try {
            return await broadcastTronContract(
                {
                    account,
                    composedStep,
                    feeLevel,
                    signedStep,
                    transactions,
                    isMevProtectionEnabled,
                    ...inputs,
                    ...(payload.kind === 'vote'
                        ? { beforePush: reportVote, onTxidMismatch: reportTxidMismatch }
                        : {}),
                },
                deps,
            );
        } catch (error) {
            if (isReported()) {
                deps.errorReporter.captureException(
                    'TRON vote broadcast failed after successful txid report.',
                    {
                        tags: {
                            'error.code': 'tron_staking_broadcast_failed_after_report',
                            ...voteTags,
                        },
                    },
                );
            }

            throw error;
        }
    };
};
