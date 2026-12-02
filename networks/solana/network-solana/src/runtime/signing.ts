import {
    type Instruction,
    type TransactionMessage,
    type TransactionMessageWithFeePayer,
    type TransactionMessageWithLifetime,
    decompileTransactionMessage,
    getBase16Encoder,
    getCompiledTransactionMessageDecoder,
    getTransactionDecoder,
    getTransactionMessageComputeUnitLimit,
    getTransactionMessageComputeUnitPrice,
    getTransactionMessagePriorityFeeLamports,
    pipe,
} from '@solana/kit';
import {
    SYSTEM_PROGRAM_ADDRESS,
    SystemInstruction,
    identifySystemInstruction,
    parseCreateAccountInstruction,
    parseTransferSolInstruction,
} from '@solana-program/system';
import {
    TOKEN_PROGRAM_ADDRESS,
    TokenInstruction,
    identifyTokenInstruction,
    parseTransferCheckedInstruction,
} from '@solana-program/token';

import { BigNumber } from '@trezor/utils';

const parseInstruction = (instruction: Instruction) => {
    // Transfer instruction decoding
    if (
        instruction.programAddress === SYSTEM_PROGRAM_ADDRESS &&
        instruction.data &&
        instruction.accounts
    ) {
        const instructionSafe = {
            ...instruction,
            data: instruction.data as Uint8Array,
            accounts: instruction.accounts,
        };
        const type = identifySystemInstruction(instructionSafe);
        if (type === SystemInstruction.TransferSol) {
            const parsed = parseTransferSolInstruction(instructionSafe);

            return { type: 'transfer-sol', parsed } as const;
        }
        if (type === SystemInstruction.CreateAccount) {
            const parsed = parseCreateAccountInstruction(instructionSafe);

            return { type: 'create-account', parsed } as const;
        }
    }

    // Tokens
    if (
        instruction.programAddress === TOKEN_PROGRAM_ADDRESS &&
        instruction.data &&
        instruction.accounts
    ) {
        const instructionSafe = {
            ...instruction,
            data: instruction.data as Uint8Array,
            accounts: instruction.accounts,
        };
        const type = identifyTokenInstruction(instructionSafe);
        if (type === TokenInstruction.TransferChecked) {
            const parsed = parseTransferCheckedInstruction(instructionSafe);

            return { type: 'transfer-checked', parsed } as const;
        }
    }

    return { type: 'other' } as const;
};

const SOLANA_BASE_FEE = 5000; // lamports
const MICRO_LAMPORTS_PER_LAMPORT = 1_000_000;

export type DecompiledMessage = {
    message: TransactionMessage & TransactionMessageWithFeePayer & TransactionMessageWithLifetime;
    baseFee: BigNumber;
    priorityFee: BigNumber;
    // Micro-lamports per compute unit, set only for a legacy or v0 message: v1 takes its priority
    // fee in lamports from its config.
    computeUnitPrice?: bigint;
    computeUnitLimit?: number;
    instructions: ReturnType<typeof parseInstruction>[];
};

const getPriorityFee = (message: DecompiledMessage['message']) => {
    if (message.version === 1) {
        return new BigNumber((getTransactionMessagePriorityFeeLamports(message) ?? 0).toString());
    }

    const computeUnitPrice = getTransactionMessageComputeUnitPrice(message) ?? 0n;
    const computeUnitLimit = getTransactionMessageComputeUnitLimit(message) ?? 0;

    // The network charges whole lamports, rounded up.
    return new BigNumber(computeUnitPrice.toString())
        .multipliedBy(computeUnitLimit)
        .dividedBy(MICRO_LAMPORTS_PER_LAMPORT)
        .decimalPlaces(0, BigNumber.ROUND_UP);
};

export const getDecompiledMessage = (
    serializedTx: string,
    serialize: boolean,
): DecompiledMessage | undefined => {
    const messageBytes = serialize
        ? pipe(serializedTx, getBase16Encoder().encode, getTransactionDecoder().decode).messageBytes
        : getBase16Encoder().encode(serializedTx);
    const compiledMessage = pipe(messageBytes, getCompiledTransactionMessageDecoder().decode);

    // The contents of address lookup tables live on chain and cannot be resolved in this
    // offline path, so a transaction referencing them (typically a dapp swap) is expected
    // to be non-decodable.
    if (
        'addressTableLookups' in compiledMessage &&
        (compiledMessage.addressTableLookups?.length ?? 0) > 0
    ) {
        return;
    }

    const message = decompileTransactionMessage(compiledMessage);
    const baseFee = new BigNumber(SOLANA_BASE_FEE).multipliedBy(
        compiledMessage.header.numSignerAccounts,
    );
    const instructions = (message.instructions as readonly Instruction[]).map(parseInstruction);

    return {
        message,
        baseFee,
        priorityFee: getPriorityFee(message),
        computeUnitPrice:
            message.version === 1 ? undefined : getTransactionMessageComputeUnitPrice(message),
        computeUnitLimit: getTransactionMessageComputeUnitLimit(message),
        instructions,
    };
};
