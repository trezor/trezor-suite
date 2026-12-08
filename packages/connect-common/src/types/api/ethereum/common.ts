import type { TokenInfo } from '@trezor/blockchain-link-types';
import { MessagesSchema as PROTO } from '@trezor/protobuf';
import type { Static } from '@trezor/schema-utils';
import { Type } from '@trezor/schema-utils';

import { FeeLevel } from '../../fees';
import { DerivationPath } from '../../params';
import type {
    PrecomposeResultFinal,
    PrecomposeResultNonFinal,
} from '../bitcoin/composeTransaction';

// ethereumSignMessage

export type EthereumSignMessage = Static<typeof EthereumSignMessage>;
export const EthereumSignMessage = Type.Object({
    path: DerivationPath,
    message: Type.String(),
    hex: Type.Optional(Type.Boolean()),
});

// ethereumSignTransaction

export type EthereumTransaction = Static<typeof EthereumTransaction>;
export const EthereumTransaction = Type.Object({
    to: Type.Union([Type.String(), Type.Null()]),
    value: Type.String(),
    gasPrice: Type.String(),
    gasLimit: Type.String(),
    maxFeePerGas: Type.Optional(Type.Undefined()),
    maxPriorityFeePerGas: Type.Optional(Type.Undefined()),
    nonce: Type.String(),
    data: Type.Optional(Type.String()),
    chainId: Type.Number(),
    txType: Type.Optional(Type.Number()),
    payment_req: Type.Optional(PROTO.PaymentRequest),
});

export type EthereumAccessList = Static<typeof EthereumAccessList>;
export const EthereumAccessList = Type.Object({
    address: Type.String(),
    storageKeys: Type.Array(Type.String()),
});

/**
 * EIP-7702 authorization to attach to an EIP-1559 transaction. The device signs it for the
 * signing account, deriving `chainId` from the transaction and setting the authorization
 * `nonce` to the transaction `nonce + 1`.
 */
export type EthereumAuthorization = Static<typeof EthereumAuthorization>;
export const EthereumAuthorization = Type.Object({
    /**
     * Address of the contract the account delegates to. Authorizing the zero address
     * revokes an existing delegation.
     */
    address: Type.String(),
});

export type EthereumTransactionEIP1559 = Static<typeof EthereumTransactionEIP1559>;
export const EthereumTransactionEIP1559 = Type.Object({
    to: Type.Union([Type.String(), Type.Null()]),
    value: Type.String(),
    gasLimit: Type.String(),
    gasPrice: Type.Optional(Type.Undefined()),
    nonce: Type.String(),
    data: Type.Optional(Type.String()),
    chainId: Type.Number(),
    maxFeePerGas: Type.String(),
    maxPriorityFeePerGas: Type.String(),
    accessList: Type.Optional(Type.Array(EthereumAccessList)),
    /**
     * EIP-7702 authorization list. When set, the device signs the authorization and embeds it into
     * a type-4 (set-code) transaction. Firmware supports exactly one authorization, so the list must
     * hold a single entry. This is an experimental feature and requires the `__experimental` opt-in.
     */
    authorizationList: Type.Optional(
        Type.Array(EthereumAuthorization, { minItems: 1, maxItems: 1 }),
    ),
    payment_req: Type.Optional(PROTO.PaymentRequest),
});

export type EthereumSignTransaction = Static<typeof EthereumSignTransaction>;
export const EthereumSignTransaction = Type.Object({
    path: DerivationPath,
    transaction: Type.Union([EthereumTransaction, EthereumTransactionEIP1559]),
    chunkify: Type.Optional(Type.Boolean()),
});

// ethereumDescribeTransaction

const EthereumToken = Type.Unsafe<TokenInfo>(Type.Object({ contract: Type.String() }));

// Describes a transaction given as to ethereumSignTransaction.
export type EthereumDescribeTransaction = Static<typeof EthereumDescribeTransaction>;
export const EthereumDescribeTransaction = Type.Object({
    path: DerivationPath,
    transaction: Type.Union([EthereumTransaction, EthereumTransactionEIP1559]),
    // The tokens of the account, which name a transferred token without a definition.
    tokens: Type.Optional(Type.Array(EthereumToken)),
});

// ethereumComposeTransaction

// An output whose amount, or all the balance, goes to its address, once it has one. As in
// composeTransaction, a payment may leave out its type.
export type EthereumComposeOutput = Static<typeof EthereumComposeOutput>;
export const EthereumComposeOutput = Type.Union([
    Type.Object({
        type: Type.Optional(Type.Literal('payment')),
        address: Type.String(),
        amount: Type.String(),
    }),
    Type.Object({ type: Type.Literal('payment-noaddress'), amount: Type.String() }),
    Type.Object({ type: Type.Literal('send-max'), address: Type.String() }),
    Type.Object({ type: Type.Literal('send-max-noaddress') }),
]);

// Composes the transaction of an output at each fee level, given in Gwei.
export type EthereumComposeTransaction = Static<typeof EthereumComposeTransaction>;
export const EthereumComposeTransaction = Type.Object({
    output: EthereumComposeOutput,
    feeLevels: Type.Array(FeeLevel),
    // The token the output transfers.
    token: Type.Optional(EthereumToken),
    // The balances paying for the transaction, in their smallest units, checked only if given.
    account: Type.Optional(
        Type.Object({
            availableBalance: Type.String(),
            tokenBalance: Type.Optional(Type.String()),
        }),
    ),
    // What sending all the balance leaves in the account, in wei.
    reserve: Type.Optional(Type.String()),
    // The calldata of the transaction.
    data: Type.Optional(Type.String()),
});

// What the device signs, but for the chain, nonce and payment request the signing adds.
export type EthereumComposedTransaction =
    | Omit<EthereumTransaction, 'chainId' | 'nonce' | 'payment_req'>
    | Omit<EthereumTransactionEIP1559, 'chainId' | 'nonce' | 'payment_req'>;

type EthereumComposeResultFees = {
    max: string | undefined;
    feeLimit?: string;
    maxFeePerGas?: string;
    maxPriorityFeePerGas?: string;
    token?: TokenInfo;
};

// The transaction at a fee level, or why the account cannot afford it.
export type EthereumComposeResult =
    | {
          type: 'error';
          error:
              | 'AMOUNT_IS_NOT_ENOUGH'
              | 'AMOUNT_NOT_ENOUGH_CURRENCY_FEE'
              | 'AMOUNT_NOT_ENOUGH_CURRENCY_FEE_WITH_ETH_AMOUNT';
      }
    | (PrecomposeResultNonFinal & EthereumComposeResultFees)
    | (PrecomposeResultFinal &
          EthereumComposeResultFees & { transaction?: EthereumComposedTransaction });

/**
 * Signed EIP-7702 authorization returned by the device. Together with the `chainId`,
 * `address` (delegate) and `nonce` that were signed it forms an entry of the transaction
 * `authorizationList`, and is also embedded into the returned `serializedTx`.
 */
export type EthereumSignedAuthorization = Static<typeof EthereumSignedAuthorization>;
export const EthereumSignedAuthorization = Type.Object({
    chainId: Type.Number(),
    address: Type.String(),
    nonce: Type.Number(),
    /** Parity of the signature `y` coordinate, `0` or `1`. */
    yParity: Type.Number(),
    r: Type.String(),
    s: Type.String(),
});

export type EthereumSignedTx = Static<typeof EthereumSignedTx>;
export const EthereumSignedTx = Type.Object({
    v: Type.String(),
    r: Type.String(),
    s: Type.String(),
    serializedTx: Type.String(),
    /** Present only for EIP-7702 transactions (when `authorizationList` was provided). */
    authorizationList: Type.Optional(Type.Array(EthereumSignedAuthorization)),
});

// ethereumSignTypedData

type EthereumSignTypedDataTypeProperty = Static<typeof EthereumSignTypedDataTypeProperty>;
const EthereumSignTypedDataTypeProperty = Type.Object({
    name: Type.String(),
    type: Type.String(),
});

export interface EthereumSignTypedDataTypes {
    EIP712Domain: EthereumSignTypedDataTypeProperty[];
    [additionalProperties: string]: EthereumSignTypedDataTypeProperty[];
}
export const EthereumSignTypedDataTypes = Type.Object(
    {
        EIP712Domain: Type.Array(EthereumSignTypedDataTypeProperty),
    },
    {
        additionalProperties: Type.Array(EthereumSignTypedDataTypeProperty),
    },
);

export interface EthereumSignTypedDataMessage<T extends EthereumSignTypedDataTypes> {
    types: T;
    primaryType: keyof T;
    domain: {
        name?: string;
        version?: string;
        chainId?: number | bigint | string;
        verifyingContract?: string;
        salt?: ArrayBuffer | string;
    };
    message: { [fieldName: string]: any };
}
export const EthereumSignTypedDataMessage = Type.Object({
    types: EthereumSignTypedDataTypes,
    primaryType: Type.String(),
    domain: Type.Object({
        name: Type.Optional(Type.String()),
        version: Type.Optional(Type.String()),
        // loosened to support string due to issue #10793
        chainId: Type.Optional(Type.Union([Type.Number(), Type.BigInt(), Type.String()])),
        verifyingContract: Type.Optional(Type.String()),
        salt: Type.Optional(Type.Union([Type.ArrayBuffer(), Type.String()])),
    }),
    message: Type.Object(
        {},
        {
            additionalProperties: Type.Any(),
        },
    ),
});

export interface EthereumSignTypedData<T extends EthereumSignTypedDataTypes> {
    path: DerivationPath;
    data: EthereumSignTypedDataMessage<T>;
    metamask_v4_compat: boolean;
    domain_separator_hash?: undefined;
    message_hash?: undefined;
    show_message_hash?: boolean;
}
export const EthereumSignTypedData = Type.Object({
    path: DerivationPath,
    data: EthereumSignTypedDataMessage,
    metamask_v4_compat: Type.Boolean(),
    domain_separator_hash: Type.Optional(Type.Undefined()),
    message_hash: Type.Optional(Type.Undefined()),
    show_message_hash: Type.Optional(Type.Boolean()),
});

/**
 * T1B1 cannot currently calculate EIP-712 hashes by itself,
 * so we have to precalculate them.
 * Used for full EIP-712 signing or blind signing.
 * Supports both T2T1 and T1B1.
 */
export interface EthereumSignTypedHash<T extends EthereumSignTypedDataTypes> {
    path: DerivationPath;
    data: EthereumSignTypedDataMessage<T>;
    metamask_v4_compat: boolean;
    domain_separator_hash: string;
    /** Not required for domain-only signing, when EIP712Domain is the `primaryType` */
    message_hash?: string;
    show_message_hash?: boolean;
}
export const EthereumSignTypedHash = Type.Object({
    path: DerivationPath,
    data: EthereumSignTypedDataMessage,
    metamask_v4_compat: Type.Boolean(),
    domain_separator_hash: Type.String(),
    message_hash: Type.Optional(Type.String()),
    show_message_hash: Type.Optional(Type.Boolean()),
});

// ethereumVerifyMessage

export type EthereumVerifyMessage = Static<typeof EthereumVerifyMessage>;
export const EthereumVerifyMessage = Type.Object({
    address: Type.String(),
    message: Type.String(),
    hex: Type.Optional(Type.Boolean()),
    signature: Type.String(),
});
