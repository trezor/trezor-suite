import {
    type ComposeStepParams,
    type ComposedStakingStep,
    type StakingProductLimits,
    ZERO_STAKING_AMOUNT,
} from '@suite-common/earn-staking-common';
import {
    Calldata,
    LIDO_REFERRAL_ADDRESS,
    type LidoDeployment,
    asEvmAddress,
} from '@trezor/network-ethereum-suite-common';
import { BigNumber } from '@trezor/utils';

import { type LidoStepPayload, parseLidoStepPayload } from './plan';
import { composeEvmContractCall, getValidCalldata } from '../../../kits/evm/compose';
import { type EvmContractCall, type EvmKitBlockchainDep } from '../../../kits/evm/types';
import { withMaxStakeAmounts } from '../../../utils/getMaxStakeAmount';

type BuildLidoContractCallParams = {
    deployment: LidoDeployment;
    owner: string;
    payload: LidoStepPayload;
};

export const buildLidoContractCall = ({
    deployment,
    owner,
    payload,
}: BuildLidoContractCallParams): EvmContractCall => {
    switch (payload.kind) {
        case 'stake':
            return {
                to: deployment.wstETHReferralStaker,
                data: getValidCalldata(
                    Calldata.evm.lido.stakeETH.encode({ referral: LIDO_REFERRAL_ADDRESS }),
                ),
                value: payload.amount,
            };
        case 'approve':
            return {
                to: deployment.wstETH,
                data: getValidCalldata(
                    Calldata.evm.erc20.approve.encode(
                        {
                            spender: deployment.withdrawalQueue,
                            amount: new BigNumber(payload.amount),
                        },
                        { sender: asEvmAddress(owner) },
                    ),
                ),
                value: ZERO_STAKING_AMOUNT,
            };
        case 'unstake':
            return {
                to: deployment.withdrawalQueue,
                data: getValidCalldata(
                    Calldata.evm.lido.requestWithdrawalsWstETH.encode(
                        {
                            amounts: payload.wstETHAmounts.map(amount => new BigNumber(amount)),
                            owner,
                        },
                        { sender: asEvmAddress(owner) },
                    ),
                ),
                value: ZERO_STAKING_AMOUNT,
            };
        case 'withdraw':
            return {
                to: deployment.withdrawalQueue,
                data: getValidCalldata(
                    Calldata.evm.lido.claimWithdrawals.encode({
                        requestIds: payload.requestIds.map(id => new BigNumber(id)),
                        hints: payload.hints.map(hint => new BigNumber(hint)),
                    }),
                ),
                value: ZERO_STAKING_AMOUNT,
            };
    }
};

type ComposeLidoStepParams = ComposeStepParams & {
    deployment: LidoDeployment;
    limits: StakingProductLimits;
};

export const composeLidoStep = async (
    { account, step, feeInfo, customFee, deployment, limits }: ComposeLidoStepParams,
    deps: EvmKitBlockchainDep,
): Promise<ComposedStakingStep> => {
    const payload = parseLidoStepPayload(step);
    const call = buildLidoContractCall({ deployment, owner: account.descriptor, payload });
    const composed = await composeEvmContractCall(
        { account, call, feeInfo, customFee, gasLimitReserve: 0 },
        deps,
    );

    const feeLevels =
        payload.kind === 'stake'
            ? withMaxStakeAmounts({
                  feeLevels: composed.feeLevels,
                  availableBalance: account.availableBalance,
                  limits,
              })
            : composed.feeLevels;

    return { ...composed, feeLevels, outputs: [{ address: call.to, amount: payload.amount }] };
};
