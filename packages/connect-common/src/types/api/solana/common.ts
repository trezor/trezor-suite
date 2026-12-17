import { MessagesSchema as PROTO } from '@trezor/protobuf';
import type { Static } from '@trezor/schema-utils';
import { Type } from '@trezor/schema-utils';

import { DerivationPath, PublicKey } from '../../params';

// solanaGetPublicKey

export type SolanaPublicKey = Static<typeof SolanaPublicKey>;
export const SolanaPublicKey = Type.Intersect([
    PublicKey,
    Type.Object({
        publicKey: Type.String(),
        publicKeyBase58: Type.String(),
    }),
]);
// Note: `publicKeyBase58` is required on Solana responses and equals
// `displayablePublicKey` from the shared `PublicKey` base.

// solanaSignTransaction

export type SolanaTxTokenAccountInfo = Static<typeof SolanaTxTokenAccountInfo>;
export const SolanaTxTokenAccountInfo = Type.Object({
    baseAddress: Type.String(),
    tokenProgram: Type.String(),
    tokenMint: Type.String(),
    tokenAccount: Type.String(),
    symbol: Type.Optional(Type.String()),
});

export type SolanaTxAdditionalInfo = Static<typeof SolanaTxAdditionalInfo>;
export const SolanaTxAdditionalInfo = Type.Object({
    tokenAccountsInfos: Type.Optional(Type.Array(SolanaTxTokenAccountInfo, { minItems: 1 })),
    isDevnet: Type.Optional(Type.Boolean()),
});

export type SolanaSignTransaction = Static<typeof SolanaSignTransaction>;
export const SolanaSignTransaction = Type.Object({
    path: Type.Union([Type.String(), Type.Array(Type.Number())]),
    serializedTx: Type.String(),
    additionalInfo: Type.Optional(SolanaTxAdditionalInfo),
    payment_req: Type.Optional(PROTO.PaymentRequest),
    serialize: Type.Optional(Type.Boolean()),
    chunkify: Type.Optional(Type.Boolean()),
    /**
     * Lets the device sign with a recent blockhash in place of the one in `serializedTx`. It asks
     * for one after the user's review with `UI_REQUESTS.REQUEST_SOLANA_BLOCKHASH`. Firmware without
     * the support and transactions with a durable nonce are signed as they are.
     */
    replaceBlockhash: Type.Optional(Type.Boolean()),
});

export type SolanaSignedTransaction = Static<typeof SolanaSignedTransaction>;
export const SolanaSignedTransaction = Type.Object({
    signature: Type.String(),
    serializedTx: Type.Optional(Type.String()),
    /** The blockhash the transaction was signed with, set when it replaced the original one. */
    blockhash: Type.Optional(Type.String()),
});

export type SolanaProgramName = Static<typeof SolanaProgramName>;
export const SolanaProgramName = Type.Union([
    Type.Literal('spl-token'),
    Type.Literal('spl-token-2022'),
]);

const SolanaTokenAccount = Type.Object({
    publicKey: Type.String(),
    balance: Type.String(),
});

const SolanaComposeTransactionCommon = {
    fromAddress: Type.String(),
    amount: Type.String(),
    blockHash: Type.String(),
    lastValidBlockHeight: Type.Number(),
    priorityFees: Type.Optional(
        Type.Object({
            computeUnitPrice: Type.String(),
            computeUnitLimit: Type.String(),
        }),
    ),
    tokenTransfer: Type.Optional(
        Type.Object({
            mint: Type.String(),
            program: SolanaProgramName,
            decimals: Type.Number(),
            accounts: Type.Array(SolanaTokenAccount),
            recipientAccountOwner: Type.Union([Type.String(), Type.Null()]),
            recipientTokenAccounts: Type.Array(SolanaTokenAccount),
        }),
    ),
    memo: Type.Optional(Type.String()),
};

const SolanaComposeSerializedTransaction = Type.Object({
    ...SolanaComposeTransactionCommon,
    toAddress: Type.Optional(Type.String()),
    serializedTx: Type.String(),
});

const SolanaComposeTransactionRaw = Type.Object({
    ...SolanaComposeTransactionCommon,
    toAddress: Type.String(), // required
    serializedTx: Type.Optional(Type.Undefined()), // forbidden
});

export const SolanaComposeTransaction = Type.Union([
    SolanaComposeSerializedTransaction,
    SolanaComposeTransactionRaw,
]);

export type SolanaComposeTransaction = Static<typeof SolanaComposeTransaction>;

export type SolanaComposedTransaction = Static<typeof SolanaComposedTransaction>;
export const SolanaComposedTransaction = Type.Object({
    serializedTx: Type.String(),
    additionalInfo: Type.Object({
        newAccountProgramName: Type.Optional(SolanaProgramName),
        tokenAccountInfo: Type.Optional(SolanaTxTokenAccountInfo),
    }),
});

// solanaSignMessage

export type SolanaSignMessage = Static<typeof SolanaSignMessage>;
export const SolanaSignMessage = Type.Object({
    path: DerivationPath,
    message: Type.String(),
    signers: Type.Optional(Type.Array(Type.String())),
    chunkify: Type.Optional(Type.Boolean()),
});

export type SolanaSignedMessage = Static<typeof SolanaSignedMessage>;
export const SolanaSignedMessage = Type.Object({
    signature: Type.String(),
    signedData: Type.Optional(Type.String()),
});
