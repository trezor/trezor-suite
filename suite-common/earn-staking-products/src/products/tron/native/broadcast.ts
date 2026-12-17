import { earnStakingWorkerBaseUrl, type reportStakingTxIds } from '@suite-common/earn-staking-api';
import {
    type BroadcastStepParams,
    STAKING_PRODUCT_ERROR_CODES,
    StakingAdapterError,
    type StakingBroadcastResult,
    type StakingErrorReporterDep,
} from '@suite-common/earn-staking-common';
import { tronHexToAddress } from '@trezor/network-tron/utils';
import { exhaustive } from '@trezor/type-utils';

import { type TronResource, type TronStepPayload, parseTronStepPayload } from './types';
import {
    type BroadcastTronContractParams,
    broadcastTronContract,
} from '../../../kits/tron/broadcast';
import {
    type TronKitBlockchainDep,
    type TronStakingTransactionSpecific,
    type TronUnsignedTx,
    parseTronSignedPayload,
    parseTronUnsignedTx,
} from '../../../kits/tron/types';
import { ZERO_STAKING_AMOUNT } from '../../../utils/stakingAmounts';

export type TronVoteReportDeps = StakingErrorReporterDep & {
    reportStakingTxIds: typeof reportStakingTxIds;
};

export type BroadcastTronNativeStepDeps = TronKitBlockchainDep & TronVoteReportDeps;

type TronPendingTransactionInputs = Pick<BroadcastTronContractParams, 'target' | 'tronSpecific'>;

const toTronSpecificResource = (resource: TronResource): string =>
    resource === 'energy' ? 'ENERGY' : 'BANDWIDTH';

type GetPendingTransactionInputsParams = {
    payload: TronStepPayload;
    unsignedTx: TronUnsignedTx;
    descriptor: string;
    composedAmount: string | undefined;
};

const getPendingTransactionInputs = ({
    payload,
    unsignedTx,
    descriptor,
    composedAmount,
}: GetPendingTransactionInputsParams): TronPendingTransactionInputs => {
    const accountTarget = (amount: string) => ({
        addresses: [descriptor],
        amount: amount as TronPendingTransactionInputs['target']['amount'],
    });
    const toSpecific = (
        contractType: string,
        operation: string,
        rest: TronStakingTransactionSpecific = {},
    ): TronStakingTransactionSpecific => ({ contractType, operation, ...rest });

    switch (payload.kind) {
        case 'freeze':
            return {
                target: accountTarget(payload.amount),
                tronSpecific: toSpecific('FreezeBalanceV2Contract', 'freeze', {
                    resource: toTronSpecificResource(payload.resource),
                    stakeAmount: payload.amount,
                }),
            };
        case 'unstake':
            return {
                target: accountTarget(payload.amount),
                tronSpecific: toSpecific('UnfreezeBalanceV2Contract', 'unstake', {
                    resource: toTronSpecificResource(payload.resource),
                    unstakeAmount: payload.amount,
                }),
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
                tronSpecific: toSpecific('VoteWitnessContract', 'vote', { votes }),
            };
        }
        case 'withdraw':
            return {
                target: accountTarget(composedAmount ?? ZERO_STAKING_AMOUNT),
                tronSpecific: toSpecific('WithdrawExpireUnfreezeContract', 'withdraw'),
            };
        case 'claim':
            return {
                target: accountTarget(composedAmount ?? ZERO_STAKING_AMOUNT),
                tronSpecific: toSpecific('WithdrawBalanceContract', 'claim'),
            };
        default:
            return exhaustive(payload);
    }
};

// The vote's txid reaches the Earn API before the push, so the provider can attribute the vote;
// a report that fails stops the push, and what goes wrong after it is reported with the legacy
// tags, never with an upstream message.
export const broadcastTronNativeStep = async (
    {
        account,
        step,
        composedStep,
        feeLevel,
        signedStep,
        transactions,
        isMevProtectionEnabled,
    }: BroadcastStepParams,
    deps: BroadcastTronNativeStepDeps,
): Promise<StakingBroadcastResult> => {
    const payload = parseTronStepPayload(step);

    const inputs = getPendingTransactionInputs({
        payload,
        unsignedTx: parseTronUnsignedTx(composedStep.unsignedTx),
        descriptor: account.descriptor,
        composedAmount: composedStep.outputs[0]?.amount,
    });

    const voteTags = { 'error.kind': 'vote', 'network.symbol': account.symbol };
    let isReported = false;

    const reportVote = async (txid: string) => {
        try {
            await deps.reportStakingTxIds({ body: { txid, network: 'tron', kind: 'vote' } });
        } catch {
            deps.errorReporter.captureException(
                'Failed to report Tron staking txid to the Earn API.',
                {
                    tags: {
                        'error.code': 'tron_staking_txid_report_failed',
                        'error.source': await earnStakingWorkerBaseUrl.get(),
                        'error.kind': 'vote',
                    },
                },
            );

            throw new StakingAdapterError(STAKING_PRODUCT_ERROR_CODES.reportFailed);
        }

        isReported = true;
    };

    let result: StakingBroadcastResult;

    try {
        result = await broadcastTronContract(
            {
                account,
                composedStep,
                feeLevel,
                signedStep,
                transactions,
                isMevProtectionEnabled,
                ...inputs,
                ...(payload.kind === 'vote' ? { beforePush: reportVote } : {}),
            },
            deps,
        );
    } catch (error) {
        if (isReported) {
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

    if (isReported && result.txid !== parseTronSignedPayload(signedStep.signedPayload).txid) {
        deps.errorReporter.captureException(
            'TRON vote broadcast txid differs from the reported signed txid.',
            {
                tags: { 'error.code': 'tron_staking_broadcast_txid_mismatch', ...voteTags },
                level: 'fatal',
            },
        );
    }

    return result;
};
