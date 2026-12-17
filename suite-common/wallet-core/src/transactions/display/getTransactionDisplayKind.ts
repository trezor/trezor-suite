import { type StakeType } from '@suite-common/wallet-types';
import { isSwapTransaction } from '@suite-common/wallet-utils';
import {
    getEvmTransactionTextSignature,
    getNativeWrapTxKind,
} from '@trezor/network-ethereum-suite-common';
import { type WalletAccountTransaction } from '@trezor/network-module-suite-common-types';
import { getStellarOperationLabel } from '@trezor/network-stellar/constants';
import { exhaustive } from '@trezor/type-utils';
import { BigNumber } from '@trezor/utils';

import { LIQUID_STAKING_CONTRACTS } from './knownProtocols';
import { type TransactionDisplayKind } from './transactionDisplayTypes';
import { getTxStakeType } from '../../staking/shared/stakingUtils';

// The selector of increaseAllowance(address,uint256), which raises an allowance like approve does.
const INCREASE_ALLOWANCE_METHOD_ID = '0x39509351';

const isNonZero = (amount: string | undefined) => !new BigNumber(amount ?? '0').isZero();

export const getEvmContractAddress = (transaction: WalletAccountTransaction) =>
    transaction.ethereumSpecific ? transaction.details.vout[0]?.addresses?.[0] : undefined;

const hasEvmCalldata = (transaction: WalletAccountTransaction) => {
    const data = transaction.ethereumSpecific?.data;

    return data !== undefined && data !== '' && data !== '0x';
};

// The amount of a transaction sent to self is its fee, so it does not count as a movement.
const hasBalanceMovement = ({
    type,
    amount,
    tokens,
    internalTransfers,
}: WalletAccountTransaction) =>
    (type !== 'self' && isNonZero(amount)) ||
    tokens.some(token => isNonZero(token.amount)) ||
    internalTransfers.some(transfer => isNonZero(transfer.amount));

/**
 * A deposit of the native coin to a liquid staking contract that returns its staking token.
 * A swap would otherwise claim it: one asset leaves, another arrives.
 */
const isLiquidStakingDeposit = (transaction: WalletAccountTransaction) => {
    const contractAddress = getEvmContractAddress(transaction)?.toLowerCase();

    return (
        contractAddress !== undefined &&
        LIQUID_STAKING_CONTRACTS.has(contractAddress) &&
        isNonZero(transaction.amount) &&
        transaction.tokens.some(token => token.type === 'recv')
    );
};

const getTronStakingKind = (
    contractType: string | undefined,
): TransactionDisplayKind | undefined => {
    switch (contractType) {
        case 'FreezeBalanceContract':
        case 'FreezeBalanceV2Contract':
            return 'stake';
        case 'UnfreezeBalanceContract':
        case 'UnfreezeBalanceV2Contract':
            return 'unstake';
        case 'WithdrawExpireUnfreezeContract':
        case 'WithdrawBalanceContract':
            return 'claim';
        case 'VoteWitnessContract':
            return 'vote';
        default:
            return undefined;
    }
};

const mapStakeTypeToKind = (
    stakeType: StakeType,
    transaction: WalletAccountTransaction,
): TransactionDisplayKind | undefined => {
    switch (stakeType) {
        case 'stake':
            return 'stake';
        case 'unstake':
            return 'unstake';
        case 'claim':
            return 'claim';
        case 'change-delegate':
            // Only Cardano's governance delegation is a vote. Solana uses the same stake type for
            // moving a stake to another validator, which keeps its generic wording.
            return transaction.cardanoSpecific ? 'vote' : undefined;
        default:
            return exhaustive(stakeType);
    }
};

const getStakingKind = (transaction: WalletAccountTransaction) => {
    // A Cardano transaction that also moves tokens is a transfer that happens to carry a
    // certificate, as isCardanoStakingTx has it.
    const isCardanoTransfer = !!transaction.cardanoSpecific && transaction.tokens.length > 0;
    const stakeType = isCardanoTransfer ? undefined : getTxStakeType(transaction);
    const stakeKind = stakeType ? mapStakeTypeToKind(stakeType, transaction) : undefined;

    if (stakeKind) {
        return stakeKind;
    }

    const tronKind = getTronStakingKind(transaction.tronSpecific?.contractType);

    if (tronKind) {
        return tronKind;
    }

    return isLiquidStakingDeposit(transaction) ? 'stake' : undefined;
};

const getApprovalKind = (transaction: WalletAccountTransaction) => {
    const { ethereumSpecific } = transaction;
    const textSignature = getEvmTransactionTextSignature(ethereumSpecific?.data);

    if (textSignature === 'approve' || textSignature === 'revoke') {
        return textSignature;
    }

    return ethereumSpecific?.parsedData?.methodId?.toLowerCase() === INCREASE_ALLOWANCE_METHOD_ID
        ? 'approve'
        : undefined;
};

const isContractDeployment = (transaction: WalletAccountTransaction) =>
    !!transaction.ethereumSpecific?.createdContract ||
    transaction.tronSpecific?.contractType === 'CreateSmartContract';

const TRON_TRANSFER_CONTRACT_TYPES: readonly string[] = [
    'TransferContract',
    'TransferAssetContract',
];

const isContractCall = (transaction: WalletAccountTransaction) => {
    if (transaction.type === 'contract') {
        return true;
    }

    if (hasBalanceMovement(transaction)) {
        return false;
    }

    const stellarFunctionName = transaction.stellarSpecific?.contractCall?.functionName;
    const tronContractType = transaction.tronSpecific?.contractType;

    return (
        (hasEvmCalldata(transaction) &&
            getEvmTransactionTextSignature(transaction.ethereumSpecific?.data) !== 'transfer') ||
        (stellarFunctionName !== undefined && stellarFunctionName !== 'transfer') ||
        (tronContractType !== undefined && !TRON_TRANSFER_CONTRACT_TYPES.includes(tronContractType))
    );
};

export const isStellarLedgerOperation = (transaction: WalletAccountTransaction) => {
    const { stellarSpecific } = transaction;

    if (!stellarSpecific || hasBalanceMovement(transaction)) {
        return false;
    }

    return (
        getStellarOperationLabel(stellarSpecific) !== undefined ||
        (stellarSpecific.operationType === 'changeTrust' && !!stellarSpecific.changeTrust)
    );
};

// Suite cancels a pending EVM transaction by sending 0 to the account itself with the same nonce.
const isEvmCancellation = (transaction: WalletAccountTransaction) =>
    !!transaction.ethereumSpecific &&
    !hasEvmCalldata(transaction) &&
    transaction.tokens.length === 0 &&
    transaction.internalTransfers.length === 0 &&
    transaction.targets.every(target => !isNonZero(target.amount));

/**
 * What happened in a transaction, as every surface names it. The first match wins. Staking comes
 * before swap on purpose: a liquid staking deposit also sends one asset and receives another.
 */
export const getTransactionDisplayKind = (
    transaction: WalletAccountTransaction,
): TransactionDisplayKind => {
    const { type } = transaction;

    if (type === 'failed') {
        return 'failed';
    }

    const wrapKind = getNativeWrapTxKind(transaction);

    if (wrapKind) {
        return wrapKind;
    }

    const stakingKind = getStakingKind(transaction);

    if (stakingKind) {
        return stakingKind;
    }

    if (isSwapTransaction(transaction)) {
        return 'swap';
    }

    const approvalKind = getApprovalKind(transaction);

    if (approvalKind) {
        return approvalKind;
    }

    if (isContractDeployment(transaction)) {
        return 'contractDeployment';
    }

    if (isContractCall(transaction)) {
        return 'contractCall';
    }

    if (isStellarLedgerOperation(transaction)) {
        return 'stellarOperation';
    }

    switch (type) {
        case 'joint':
            return 'coinjoin';
        case 'self':
            return isEvmCancellation(transaction) ? 'cancelled' : 'sentToSelf';
        case 'sent':
            return 'sent';
        case 'recv':
            return 'received';
        case 'contract':
            return 'contractCall';
        case 'unknown':
            return 'unknown';
        default:
            return exhaustive(type);
    }
};
