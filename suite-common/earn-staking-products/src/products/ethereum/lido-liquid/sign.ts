import {
    STAKING_PRODUCT_ERROR_CODES,
    type SignStepParams,
    type SignedStakingStep,
    type StakingAccount,
    StakingAdapterError,
    type StakingProductErrorCode,
} from '@suite-common/earn-staking-common';
import type { GetTrezorBlockchainDep } from '@trezor/blockchain-core';
import { asCoinSymbol } from '@trezor/connect-common';
import {
    Calldata,
    LidoContractReads,
    type LidoDeployment,
} from '@trezor/network-ethereum-suite-common';

import { buildLidoContractCall } from './compose';
import { type LidoStepPayload, parseLidoStepPayload } from './plan';
import { getWstETHBalance } from './position';
import { getEthereumLidoLiquidProductTransactions } from './transactions';
import { getValidCalldata } from '../../../kits/evm/compose';
import { signEvmTransaction } from '../../../kits/evm/sign';
import { type EvmKitDeps, parseEvmUnsignedTx } from '../../../kits/evm/types';

type LidoRpcDep = GetTrezorBlockchainDep<'evmRpcCall'>;

const staleError = (code: StakingProductErrorCode) =>
    new StakingAdapterError(code, { isAccountStale: true });

type VerifyLidoStateParams = {
    account: StakingAccount;
    deployment: LidoDeployment;
    payload: LidoStepPayload;
};

const verifyLidoState = async (
    { account, deployment, payload }: VerifyLidoStateParams,
    deps: LidoRpcDep,
): Promise<void> => {
    const owner = account.descriptor;
    const read = async (to: string, data: string) => {
        const response = await deps.getTrezorBlockchain().evmRpcCall({
            coin: asCoinSymbol(account.symbol),
            identity: account.deviceState,
            from: owner,
            to,
            data,
        });

        if (!response.success) {
            throw new StakingAdapterError(STAKING_PRODUCT_ERROR_CODES.backendUnavailable);
        }

        return response.payload.data;
    };

    const { stETH, wstETH, withdrawalQueue } = deployment;

    if (payload.kind === 'stake') {
        const limit = LidoContractReads.getCurrentStakeLimit;

        if (limit.decode(await read(stETH, limit.encode())) < BigInt(payload.amount)) {
            throw staleError(STAKING_PRODUCT_ERROR_CODES.operationUnavailable);
        }

        return;
    }

    if (payload.kind === 'withdraw') {
        // A finalized request can be transferred to another owner before the device prompt.
        const requestIds = payload.requestIds.map(BigInt);
        const hints = payload.hints.map(BigInt);
        const { getWithdrawalStatus, getClaimableEther } = LidoContractReads;
        const [statuses, amounts] = await Promise.all([
            read(withdrawalQueue, getWithdrawalStatus.encode({ requestIds })).then(
                getWithdrawalStatus.decode,
            ),
            read(withdrawalQueue, getClaimableEther.encode({ requestIds, hints })).then(
                getClaimableEther.decode,
            ),
        ]);

        if (
            statuses.length !== requestIds.length ||
            statuses.some(
                status =>
                    status.isClaimed ||
                    !status.isFinalized ||
                    status.owner.toLowerCase() !== owner.toLowerCase(),
            )
        ) {
            throw staleError(STAKING_PRODUCT_ERROR_CODES.withdrawRequestNotFilled);
        }

        if (
            amounts.length !== requestIds.length ||
            amounts.reduce((sum, amount) => sum + amount, 0n) !== BigInt(payload.amount)
        ) {
            throw staleError(STAKING_PRODUCT_ERROR_CODES.withdrawAmountChanged);
        }

        return;
    }

    const allowanceCall = getValidCalldata(
        Calldata.evm.erc20.allowance.encode({ owner, spender: withdrawalQueue }),
    );

    const { isPaused } = LidoContractReads;
    const [paused, allowance] = await Promise.all([
        read(withdrawalQueue, isPaused.encode()).then(isPaused.decode),
        read(wstETH, allowanceCall).then(BigInt),
    ]);

    if (paused) throw staleError(STAKING_PRODUCT_ERROR_CODES.operationUnavailable);

    // Refuse a redundant approval as well as a request that no longer has the allowance.
    const needsApproval = allowance < BigInt(payload.amount);

    if (needsApproval !== (payload.kind === 'approve')) {
        throw staleError(STAKING_PRODUCT_ERROR_CODES.composedStepStale);
    }
};

type SignLidoStepParams = SignStepParams & { deployment: LidoDeployment };

export const signLidoStep = async (
    params: SignLidoStepParams,
    deps: EvmKitDeps & LidoRpcDep,
): Promise<SignedStakingStep> => {
    const { deployment, account } = params;
    const payload = parseLidoStepPayload(params.step);
    const call = buildLidoContractCall({ deployment, owner: account.descriptor, payload });
    const unsignedTx = parseEvmUnsignedTx(params.composedStep.unsignedTx);

    if (
        unsignedTx.to !== call.to ||
        unsignedTx.data !== call.data ||
        unsignedTx.value !== call.value
    ) {
        throw new StakingAdapterError(STAKING_PRODUCT_ERROR_CODES.calldataMismatch);
    }

    return await signEvmTransaction(
        {
            ...params,
            verifyWhileResolvingNonce: () =>
                verifyLidoState({ account, deployment, payload }, deps),
            verifyBeforeDevice: () => {
                if (payload.kind === 'stake') return;

                const { pendingTransactions } = getEthereumLidoLiquidProductTransactions({
                    transactions: params.getTransactions(),
                    deployment,
                });

                if (pendingTransactions.length > 0) {
                    throw staleError(STAKING_PRODUCT_ERROR_CODES.operationUnavailable);
                }

                if (
                    payload.kind !== 'withdraw' &&
                    BigInt(getWstETHBalance(params.getAccount(), deployment)) <
                        BigInt(payload.amount)
                ) {
                    throw staleError(STAKING_PRODUCT_ERROR_CODES.unstakeAboveStaked);
                }
            },
        },
        deps,
    );
};
