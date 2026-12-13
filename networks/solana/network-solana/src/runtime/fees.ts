import {
    decompileTransactionMessage,
    decompileTransactionMessageFetchingLookupTables,
    getBase16Encoder,
    getBase64Decoder,
    getCompiledTransactionMessageDecoder,
    getCompiledTransactionMessageEncoder,
    getTransactionDecoder,
    getTransactionEncoder,
    getTransactionMessageComputeUnitLimit,
    getTransactionMessagePriorityFeeLamports,
    isWritableRole,
    pipe,
} from '@solana/kit';
import {
    MAX_COMPUTE_UNIT_LIMIT,
    SET_COMPUTE_UNIT_LIMIT_DISCRIMINATOR,
    getSetComputeUnitLimitInstructionDataEncoder,
} from '@solana-program/compute-budget';
import { getTokenSize as _getTokenSize } from '@solana-program/token';
import { getTokenSize as _getToken2022Size } from '@solana-program/token-2022';

import { BigNumber, safeBigIntStringify } from '@trezor/utils';

import {
    COMPUTE_BUDGET_PROGRAM_ID,
    RPC_COMMITMENT,
    SOL_BASE_FEE,
    STAKE_ACCOUNT_V2_SIZE,
} from '../constants';
import type {
    Address,
    Base64EncodedWireTransaction,
    CompiledTransactionMessageWithLifetime,
    GetFeeForMessageApi,
    GetRecentPrioritizationFeesApi,
    LegacyCompiledTransactionMessage,
    Rpc,
    SignaturesMap,
    SimulateTransactionApi,
    SolanaAPI,
    TokenProgramName,
    TransactionMessage,
    TransactionMessageBytes,
    TransactionMessageBytesBase64,
    TransactionMessageWithFeePayer,
    V0CompiledTransactionMessage,
    V1CompiledTransactionMessage,
} from '../types';

const DEFAULT_COMPUTE_UNIT_PRICE_MICROLAMPORTS = BigInt(300_000); // micro-lamports, value taken from other wallets

type CompiledTransactionMessageV0OrLegacy =
    LegacyCompiledTransactionMessage | V0CompiledTransactionMessage;

const stripComputeBudgetInstructions = (message: CompiledTransactionMessageV0OrLegacy) => ({
    ...message,
    // Remove ComputeBudget instructions from the message when estimating the base fee
    // since the exact priority fees are computed separately and getFeeForMessage also
    // considers priority fees.
    instructions: message.instructions.filter(
        instruction =>
            message.staticAccounts[instruction.programAddressIndex] !== COMPUTE_BUDGET_PROGRAM_ID,
    ),
});

// increase compute unit limit to maximum for priority fee simulation
// avoid simulation fail in case instructions are wrong (e.g. from backend)
const bumpUnitLimitComputeBudgetInstructions = (
    message: CompiledTransactionMessageV0OrLegacy,
): CompiledTransactionMessageV0OrLegacy => ({
    ...message,
    instructions: message.instructions.map(ix => {
        if (
            message.staticAccounts[ix.programAddressIndex] === COMPUTE_BUDGET_PROGRAM_ID &&
            ix.data?.[0] === SET_COMPUTE_UNIT_LIMIT_DISCRIMINATOR
        ) {
            const data = getSetComputeUnitLimitInstructionDataEncoder().encode({
                units: MAX_COMPUTE_UNIT_LIMIT,
            });

            return { ...ix, data };
        }

        return ix;
    }),
});

const getBaseFee = async (
    api: Rpc<GetFeeForMessageApi>,
    message: CompiledTransactionMessageV0OrLegacy,
) => {
    const messageWithoutComputeBudget = pipe(
        stripComputeBudgetInstructions(message),
        getCompiledTransactionMessageEncoder().encode,
        getBase64Decoder().decode,
    ) as TransactionMessageBytesBase64;
    const result = await api.getFeeForMessage(messageWithoutComputeBudget).send();

    // The result can be null, for example if the transaction blockhash is invalid.
    // In this case, we should fall back to the default fee.
    return result.value ?? SOL_BASE_FEE * BigInt(message.header.numSignerAccounts);
};

// More about Solana priority fees here:
// https://solana.com/developers/guides/advanced/how-to-use-priority-fees#how-do-i-estimate-priority-fees
const getPriorityFee = async (
    api: Rpc<GetRecentPrioritizationFeesApi & SimulateTransactionApi>,
    decompiledMessage: TransactionMessage & TransactionMessageWithFeePayer,
    compiledMessage: CompiledTransactionMessageV0OrLegacy,
    signatures: SignaturesMap,
) => {
    const affectedAccounts = new Set<Address>(
        decompiledMessage.instructions
            .flatMap(instruction => instruction.accounts ?? [])
            .filter(({ role }) => isWritableRole(role))
            .map(({ address }) => address),
    );

    // Reconstruct TX for simulation
    const messageBytes = pipe(
        bumpUnitLimitComputeBudgetInstructions(compiledMessage),
        getCompiledTransactionMessageEncoder().encode,
    ) as TransactionMessageBytes;

    const rawTx = pipe(
        {
            messageBytes,
            signatures,
        },
        getTransactionEncoder().encode,
        getBase64Decoder().decode,
    ) as Base64EncodedWireTransaction;

    const simulated = await api
        .simulateTransaction(rawTx, {
            commitment: RPC_COMMITMENT,
            encoding: 'base64',
            sigVerify: false,
            replaceRecentBlockhash: true,
        })
        .send();

    if (simulated.value.err != null || simulated.value.unitsConsumed == null) {
        const stringifiedError = safeBigIntStringify(simulated.value.err);

        console.error('Could not simulate transaction:', stringifiedError);
        throw new Error(`Could not simulate transaction: ${stringifiedError}`);
    }

    // Add 20% margin to the computed limit
    const computeUnitLimit = new BigNumber(simulated.value.unitsConsumed.toString())
        .times(1.2)
        .decimalPlaces(0, BigNumber.ROUND_UP);

    // Local fees from API
    const recentFees = await api.getRecentPrioritizationFees(Array.from(affectedAccounts)).send();

    const sortedFees = recentFees.map(a => a.prioritizationFee).sort((a, b) => Number(b - a));
    const index = Math.floor(recentFees.length / 4);
    // @ts-expect-error: indexing with noUncheckedIndexedAccess
    const networkPriorityFee: (typeof sortedFees)[number] = sortedFees[index]; // 25th percentile because many 0 priority fees are expected

    const computeUnitPrice =
        networkPriorityFee > DEFAULT_COMPUTE_UNIT_PRICE_MICROLAMPORTS
            ? networkPriorityFee
            : DEFAULT_COMPUTE_UNIT_PRICE_MICROLAMPORTS;

    const fee = new BigNumber(computeUnitPrice.toString())
        .times(10 ** -6) // microLamports -> Lamports
        .times(computeUnitLimit)
        .decimalPlaces(0, BigNumber.ROUND_UP)
        .toString(10);

    return {
        computeUnitPrice: computeUnitPrice.toString(10),
        computeUnitLimit: computeUnitLimit.toString(10),
        fee,
    };
};

type AccountProgramName = TokenProgramName | 'staking';

const getAccountProgramSize = (programName: AccountProgramName) =>
    ({
        staking: STAKE_ACCOUNT_V2_SIZE,
        'spl-token': _getTokenSize(),
        'spl-token-2022': _getToken2022Size(),
    })[programName];

const getAccountCreationFee = (
    api: SolanaAPI,
    newAccountProgramName: AccountProgramName | undefined,
) =>
    newAccountProgramName
        ? api.rpc
              .getMinimumBalanceForRentExemption(
                  BigInt(getAccountProgramSize(newAccountProgramName)),
              )
              .send()
        : BigInt(0);

// v1 takes a flat priority fee in lamports from its config and ignores ComputeBudget instructions,
// so the fee is read from the transaction and not estimated.
const getV1Fees = (
    message: V1CompiledTransactionMessage & CompiledTransactionMessageWithLifetime,
) => {
    // v1 has no address lookup tables, so it decompiles without the RPC.
    const decompiledTransactionMessage = decompileTransactionMessage(message);
    const computeUnitLimit = getTransactionMessageComputeUnitLimit(decompiledTransactionMessage);
    const priorityFeeLamports = getTransactionMessagePriorityFeeLamports(
        decompiledTransactionMessage,
    );

    return {
        // getFeeForMessage would include the priority fee from the config, so the fixed fee per
        // signature is used instead.
        baseFee: SOL_BASE_FEE * BigInt(message.header.numSignerAccounts),
        priorityFee: {
            // v1 has no compute unit price.
            computeUnitPrice: '0',
            computeUnitLimit: (computeUnitLimit ?? 0).toString(10),
            fee: (priorityFeeLamports ?? BigInt(0)).toString(10),
        },
        decompiledTransactionMessage,
    };
};

export const getFees = async (
    messageHex: string,
    newAccountProgramName: AccountProgramName | undefined,
    api: SolanaAPI,
) => {
    const transaction = pipe(messageHex, getBase16Encoder().encode, getTransactionDecoder().decode);
    const message = pipe(transaction.messageBytes, getCompiledTransactionMessageDecoder().decode);

    if (message.version === 1) {
        const accountCreationFee = await getAccountCreationFee(api, newAccountProgramName);

        return { ...getV1Fees(message), accountCreationFee };
    }

    const decompiledTransactionMessage = await decompileTransactionMessageFetchingLookupTables(
        message,
        api.rpc,
    );

    const priorityFee = await getPriorityFee(
        api.rpc,
        decompiledTransactionMessage,
        message,
        transaction.signatures,
    );

    const baseFee = await getBaseFee(api.rpc, message);

    const accountCreationFee = await getAccountCreationFee(api, newAccountProgramName);

    return { baseFee, priorityFee, accountCreationFee, decompiledTransactionMessage };
};

// Simulates a serialized transaction, signed or not, on the newest state the
// backend has, and returns the error the chain would refuse it with, or null.
export const simulateSerializedTransaction = async (
    rpc: Rpc<SimulateTransactionApi>,
    rawTx: string,
) => {
    const { value } = await rpc
        .simulateTransaction(
            pipe(
                rawTx,
                getBase16Encoder().encode,
                getBase64Decoder().decode,
            ) as Base64EncodedWireTransaction,
            {
                commitment: 'processed',
                encoding: 'base64',
                sigVerify: false,
                replaceRecentBlockhash: false,
            },
        )
        .send();

    return value.err;
};
