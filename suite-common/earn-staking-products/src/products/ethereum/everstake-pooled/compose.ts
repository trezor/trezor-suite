import {
    type ComposeStepParams,
    type ComposedStakingStep,
    STAKING_PRODUCT_ERROR_CODES,
    StakingAdapterError,
    type StakingFeeLevels,
    type StakingProductLimits,
} from '@suite-common/earn-staking-common';
import {
    Calldata,
    STAKE_GAS_LIMIT_RESERVE,
    UNSTAKE_INTERCHANGES,
} from '@trezor/network-ethereum-suite-common';
import { BigNumber, typedObjectTransformValues } from '@trezor/utils';

import { verifyEverstakeCalldata } from './calldata';
import { type EverstakePoolDeployment } from './deployments';
import {
    type EthereumEverstakePooledStepPayload,
    parseEthereumEverstakePooledStepPayload,
} from './types';
import { composeEvmContractCall } from '../../../kits/evm/compose';
import { type EvmContractCall, type EvmKitBlockchainDep } from '../../../kits/evm/types';
import { getMaxStakeAmountAfterFee } from '../../../utils/getMaxStakeAmount';
import { ZERO_STAKING_AMOUNT } from '../../../utils/stakingAmounts';

// The encoder's calldata, or the refusal when it did not accept the arguments.
const getValidCalldata = (result: { isValid: boolean; data: string | null }): string => {
    if (!result.isValid || result.data === null) {
        throw new StakingAdapterError(STAKING_PRODUCT_ERROR_CODES.calldataInvalid);
    }

    return result.data;
};

export type BuildEverstakeContractCallParams = {
    payload: EthereumEverstakePooledStepPayload;
    deployment: EverstakePoolDeployment;
    /** The Everstake SDK source the calldata attributes the call to: the app's own. */
    sdkSource: string;
};

export const buildEverstakeContractCall = ({
    payload,
    deployment,
    sdkSource,
}: BuildEverstakeContractCallParams): EvmContractCall => {
    const source = new BigNumber(sdkSource);

    switch (payload.kind) {
        case 'stake':
            return {
                to: deployment.poolAddress,
                data: getValidCalldata(Calldata.evm.everstake.stake.encode({ source })),
                value: payload.amount,
            };
        case 'unstake':
            return {
                to: deployment.poolAddress,
                data: getValidCalldata(
                    Calldata.evm.everstake.unstake.encode({
                        value: new BigNumber(payload.amount),
                        allowedInterchangeNum: new BigNumber(UNSTAKE_INTERCHANGES),
                        source,
                    }),
                ),
                value: ZERO_STAKING_AMOUNT,
            };
        case 'withdraw':
            return {
                to: deployment.accountingAddress,
                data: getValidCalldata(Calldata.evm.everstake.claimWithdrawRequest.encode({})),
                value: ZERO_STAKING_AMOUNT,
            };
    }
};

type WithMaxStakeAmountParams = {
    feeLevels: StakingFeeLevels;
    availableBalance: string;
    limits: StakingProductLimits;
};

// A level the balance cannot pay keeps its fee, so it gets a max too: the form composes that
// amount again, as Max from the amount bounds leaves nothing for the fee. A balance that cannot
// pay the fee and the minimum stake gets no max.
const withMaxStakeAmount = ({
    feeLevels,
    availableBalance,
    limits,
}: WithMaxStakeAmountParams): StakingFeeLevels =>
    typedObjectTransformValues(feeLevels, level => {
        if (level?.fee === undefined) return level;

        const max = getMaxStakeAmountAfterFee({ availableBalance, fee: level.fee, limits });

        if (max === null) {
            return level;
        }

        return { ...level, max };
    });

export type ComposeEthereumEverstakePooledStepParams = ComposeStepParams & {
    deployment: EverstakePoolDeployment;
    sdkSource: string;
    limits: StakingProductLimits;
};

// The review shows the amount of the operation, which an unstake carries in its calldata and a
// withdrawal takes from the position at plan time, rather than in the value sent.
export const composeEthereumEverstakePooledStep = async (
    {
        account,
        step,
        feeInfo,
        customFee,
        deployment,
        sdkSource,
        limits,
    }: ComposeEthereumEverstakePooledStepParams,
    deps: EvmKitBlockchainDep,
): Promise<ComposedStakingStep> => {
    const payload = parseEthereumEverstakePooledStepPayload(step);
    const call = buildEverstakeContractCall({ payload, deployment, sdkSource });

    verifyEverstakeCalldata({ payload, call, deployment, sdkSource });

    const composed = await composeEvmContractCall(
        { account, call, feeInfo, customFee, gasLimitReserve: STAKE_GAS_LIMIT_RESERVE },
        deps,
    );

    const feeLevels =
        payload.kind === 'stake'
            ? withMaxStakeAmount({
                  feeLevels: composed.feeLevels,
                  availableBalance: account.availableBalance,
                  limits,
              })
            : composed.feeLevels;

    return { ...composed, feeLevels, outputs: [{ address: call.to, amount: payload.amount }] };
};
