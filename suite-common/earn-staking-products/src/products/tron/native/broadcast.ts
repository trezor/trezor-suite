import {
    type BroadcastStepParams,
    STAKING_PRODUCT_ERROR_CODES,
    StakingAdapterError,
    type StakingBroadcastResult,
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
    parseTronUnsignedTx,
} from '../../../kits/tron/types';
import { ZERO_STAKING_AMOUNT } from '../../../utils/stakingAmounts';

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

export const broadcastTronNativeStep = (
    {
        account,
        step,
        composedStep,
        feeLevel,
        signedStep,
        transactions,
        isMevProtectionEnabled,
    }: BroadcastStepParams,
    deps: TronKitBlockchainDep,
): Promise<StakingBroadcastResult> =>
    broadcastTronContract(
        {
            account,
            composedStep,
            feeLevel,
            signedStep,
            transactions,
            isMevProtectionEnabled,
            ...getPendingTransactionInputs({
                payload: parseTronStepPayload(step),
                unsignedTx: parseTronUnsignedTx(composedStep.unsignedTx),
                descriptor: account.descriptor,
                composedAmount: composedStep.outputs[0]?.amount,
            }),
        },
        deps,
    );
