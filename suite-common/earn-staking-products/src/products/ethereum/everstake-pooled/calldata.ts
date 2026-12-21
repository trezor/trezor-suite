import {
    STAKING_PRODUCT_ERROR_CODES,
    StakingAdapterError,
    type StakingAmount,
} from '@suite-common/earn-staking-common';
import {
    type HexString,
    UNSTAKE_INTERCHANGES,
    Verifier,
} from '@trezor/network-ethereum-suite-common';
import { BigNumber, isHex } from '@trezor/utils';

import { type EverstakePoolDeployment } from './deployments';
import { type EthereumEverstakePooledStepPayload } from './types';
import { type EvmContractCall } from '../../../kits/evm/types';
import { ZERO_STAKING_AMOUNT } from '../../../utils/stakingAmounts';

const getExpectedContractAddress = (
    payload: EthereumEverstakePooledStepPayload,
    deployment: EverstakePoolDeployment,
): string => (payload.kind === 'withdraw' ? deployment.accountingAddress : deployment.poolAddress);

// A stake sends its amount as the value; an unstake and a withdrawal send nothing.
const getExpectedValue = (payload: EthereumEverstakePooledStepPayload): StakingAmount =>
    payload.kind === 'stake' ? payload.amount : ZERO_STAKING_AMOUNT;

const isCalldataOf = (
    payload: EthereumEverstakePooledStepPayload,
    data: HexString,
    source: bigint,
): boolean => {
    switch (payload.kind) {
        case 'stake':
            return Verifier.evm.everstake.stake(data, { source }).isValid;
        case 'unstake':
            return Verifier.evm.everstake.unstake(data, {
                value: BigInt(payload.amount),
                allowedInterchangeNum: UNSTAKE_INTERCHANGES,
                source,
            }).isValid;
        case 'withdraw':
            return Verifier.evm.everstake.claimWithdrawRequest(data, {}).isValid;
    }
};

type VerifyEverstakeCalldataParams = {
    payload: EthereumEverstakePooledStepPayload;
    call: EvmContractCall;
    deployment: EverstakePoolDeployment;
    sdkSource: string;
};

export const verifyEverstakeCalldata = ({
    payload,
    call,
    deployment,
    sdkSource,
}: VerifyEverstakeCalldataParams): void => {
    const isExpectedContract =
        call.to.toLowerCase() === getExpectedContractAddress(payload, deployment).toLowerCase();
    const isExpectedValue = new BigNumber(call.value).eq(getExpectedValue(payload));

    if (
        !isExpectedContract ||
        !isExpectedValue ||
        !isHex(call.data) ||
        !isCalldataOf(payload, call.data, BigInt(sdkSource))
    ) {
        throw new StakingAdapterError(STAKING_PRODUCT_ERROR_CODES.calldataMismatch);
    }
};
