import { type EvmFeeHex, type EvmHexString, parseEvmFeeHex } from '@suite-common/schemas/src/evm';
import { type FormState, type YieldClaimReward } from '@suite-common/wallet-types';
import { fromHex, fromIntegerString, sanitizeHex } from '@suite-common/wallet-utils';
import { type EthereumSignTransaction, type FeeLevel } from '@trezor/connect-common';
import { Calldata, asEvmAddress } from '@trezor/network-ethereum-suite-common';
import { type PrecomposedTransactionFinal } from '@trezor/network-module-suite-common-types';
import { BigNumber } from '@trezor/utils';

export type ClaimReward = {
    amount: string;
    proofs: string[];
    token: {
        address: string;
        symbol: string;
    };
};

type ClaimReviewReward = Pick<ClaimReward, 'token'>;

type UnsignedClaimTransactionBase = {
    to: EvmHexString;
    data: EvmHexString;
    chainId: number;
    gasLimit: string;
    nonce: string;
};

type UnsignedClaimTransactionFee =
    | {
          gasPrice: string;
          maxFeePerGas?: never;
          maxPriorityFeePerGas?: never;
      }
    | {
          gasPrice?: never;
          maxFeePerGas: string;
          maxPriorityFeePerGas: string;
      };

export type UnsignedClaimTransaction = UnsignedClaimTransactionBase & UnsignedClaimTransactionFee;

type AssertRewardsMatchClaimCalldataParams = {
    data: EvmHexString;
    rewards: ClaimReviewReward[];
};

type BuildClaimCalldataParams = {
    senderAddress: string;
    rewards: ClaimReward[];
};

type BuildUnsignedClaimTransactionParams = {
    contractAddress: EvmHexString;
    data: EvmHexString;
    chainId: number;
    fee: {
        gasLimit: string;
    } & UnsignedClaimTransactionFee;
    nonce: string | number;
};

type BuildClaimReviewStateParams = {
    data: EvmHexString;
    contractAddress: EvmHexString;
    fee: EvmFeeHex;
    rewards: ClaimReviewReward[];
    selectedFeeLevel?: FeeLevel['label'];
};

type BuildClaimReviewStateResult = {
    formState: FormState;
    precomposedTransaction: PrecomposedTransactionFinal;
    availableRewards: YieldClaimReward[];
};

type GetClaimTransactionForSigningParams = {
    unsignedTransaction: UnsignedClaimTransaction;
    fee: EvmFeeHex;
};

type BuildClaimTransactionReviewParams = {
    unsignedTransaction: UnsignedClaimTransaction;
    selectedFee?: unknown;
    rewards: ClaimReviewReward[];
    selectedFeeLevel?: FeeLevel['label'];
};

type BuildClaimTransactionReviewResult = BuildClaimReviewStateResult & {
    transactionForSigning: EthereumSignTransaction['transaction'];
};

type ClaimEip1559Fields = {
    maxFeePerGas?: string;
    maxPriorityFeePerGas?: string;
};

const getNonceHex = (nonceValue: string | number): `0x${string}` => {
    if (typeof nonceValue === 'string' && nonceValue.startsWith('0x')) {
        return nonceValue as `0x${string}`;
    }

    const nonce = new BigNumber(nonceValue);

    if (nonce.isNaN() || !nonce.isFinite()) {
        throw new Error('Claim transaction nonce is invalid.');
    }

    return `0x${nonce.toString(16)}`;
};

const getClaimFeeData = (fee: EvmFeeHex) => {
    const gasPriceHex = fee.type === 'eip1559' ? fee.maxFeePerGas : fee.gasPrice;
    const gasLimit = fromHex(fee.gasLimit).toBigNumber();
    const gasPrice = fromHex(gasPriceHex).toBigNumber();

    return {
        feeWei: gasLimit.multipliedBy(gasPrice).toFixed(0),
        feeLimitWei: gasLimit.toFixed(0),
        feePerUnitGwei: fromHex(gasPriceHex).asWei().toGwei(),
        eip1559Fields: (fee.type === 'eip1559'
            ? {
                  maxFeePerGas: fromHex(fee.maxFeePerGas).asWei().toGwei(),
                  maxPriorityFeePerGas: fromHex(fee.maxPriorityFeePerGas).asWei().toGwei(),
              }
            : {}) satisfies ClaimEip1559Fields,
    };
};

const assertRewardsMatchClaimCalldata = ({
    data,
    rewards,
}: AssertRewardsMatchClaimCalldataParams) => {
    const decodedClaim = Calldata.evm.distributor.claim.decode(data);

    if (!decodedClaim) {
        throw new Error('Failed to decode claim transaction data.');
    }

    const claimedTokens = decodedClaim.tokens;
    const doRewardsMatchCalldata =
        claimedTokens.length === rewards.length &&
        rewards.every(
            (reward, index) => reward.token.address.toLowerCase() === claimedTokens[index],
        );

    if (!doRewardsMatchCalldata) {
        throw new Error('Claim rewards do not match the claim transaction data.');
    }
};

export const buildClaimCalldata = ({ senderAddress, rewards }: BuildClaimCalldataParams) => {
    const sender = asEvmAddress(senderAddress);
    const claimResult = Calldata.evm.distributor.claim.encode(
        {
            users: rewards.map(() => sender),
            tokens: rewards.map(reward => asEvmAddress(reward.token.address)),
            amounts: rewards.map(reward => new BigNumber(reward.amount)),
            proofs: rewards.map(reward => reward.proofs),
        },
        { sender },
    );

    if (!claimResult.isValid || !claimResult.data) {
        const issues = claimResult.errors.map(issue => issue.code).join(', ');

        throw new Error(`Failed to build claim calldata${issues ? `: ${issues}` : '.'}`);
    }

    return claimResult.data;
};

export const buildUnsignedClaimTransaction = ({
    contractAddress,
    data,
    chainId,
    fee,
    nonce,
}: BuildUnsignedClaimTransactionParams): UnsignedClaimTransaction => {
    const commonFields = {
        to: contractAddress,
        data,
        chainId,
        gasLimit: fee.gasLimit,
        nonce: nonce.toString(),
    };

    if (fee.maxFeePerGas && fee.maxPriorityFeePerGas) {
        return {
            ...commonFields,
            maxFeePerGas: fee.maxFeePerGas,
            maxPriorityFeePerGas: fee.maxPriorityFeePerGas,
        };
    }

    if (fee.gasPrice) {
        return {
            ...commonFields,
            gasPrice: fee.gasPrice,
        };
    }

    throw new Error('Fee information is missing for the transaction.');
};

export const buildClaimReviewState = ({
    data,
    contractAddress,
    fee,
    rewards,
    selectedFeeLevel = 'custom',
}: BuildClaimReviewStateParams): BuildClaimReviewStateResult => {
    const { feeWei, feeLimitWei, feePerUnitGwei, eip1559Fields } = getClaimFeeData(fee);
    const availableRewards = rewards.map(reward => ({
        tokenAddress: reward.token.address,
        tokenSymbol: reward.token.symbol,
    }));

    const formState: FormState = {
        outputs: [
            {
                type: 'payment',
                address: contractAddress,
                amount: '0',
                fiat: '',
                currency: { value: '', label: '' },
                token: null,
                dataHex: data,
            },
        ],
        selectedFee: selectedFeeLevel,
        feePerUnit: feePerUnitGwei,
        feeLimit: feeLimitWei,
        maxFeePerGas: eip1559Fields.maxFeePerGas,
        maxPriorityFeePerGas: eip1559Fields.maxPriorityFeePerGas,
        options: ['broadcast', 'transactionData'],
        transactionData: data,
        isCoinControlEnabled: false,
        hasCoinControlBeenOpened: false,
        selectedUtxos: [],
    };

    const precomposedTransaction: PrecomposedTransactionFinal = {
        type: 'final',
        bytes: 0,
        inputs: [],
        outputs: [{ address: contractAddress, amount: '0' }],
        outputsPermutation: [0],
        totalSpent: feeWei,
        fee: feeWei,
        feePerByte: feePerUnitGwei,
        feeLimit: feeLimitWei,
        maxFeePerGas: eip1559Fields.maxFeePerGas,
        maxPriorityFeePerGas: eip1559Fields.maxPriorityFeePerGas,
    };

    return { formState, precomposedTransaction, availableRewards };
};

export const getClaimTransactionForSigning = ({
    unsignedTransaction,
    fee,
}: GetClaimTransactionForSigningParams): EthereumSignTransaction['transaction'] => {
    const commonFields = {
        to: unsignedTransaction.to,
        chainId: unsignedTransaction.chainId,
        value: '0x0',
        nonce: getNonceHex(unsignedTransaction.nonce),
        data: sanitizeHex(unsignedTransaction.data) as `0x${string}`,
        gasLimit: fee.gasLimit,
    };

    if (fee.type === 'eip1559') {
        return {
            ...commonFields,
            maxFeePerGas: fee.maxFeePerGas,
            maxPriorityFeePerGas: fee.maxPriorityFeePerGas,
        };
    }

    return {
        ...commonFields,
        gasPrice: fee.gasPrice,
    };
};

const getUnsignedClaimTransactionFee = ({
    gasLimit,
    gasPrice,
    maxFeePerGas,
    maxPriorityFeePerGas,
}: UnsignedClaimTransaction): EvmFeeHex => {
    const gasLimitHex = fromIntegerString(gasLimit).toHex();

    if (maxFeePerGas && maxPriorityFeePerGas) {
        return {
            type: 'eip1559',
            gasLimit: gasLimitHex,
            maxFeePerGas: fromIntegerString(maxFeePerGas).toHex(),
            maxPriorityFeePerGas: fromIntegerString(maxPriorityFeePerGas).toHex(),
            baseFeePerGas: '0x0',
        };
    }

    if (gasPrice) {
        return {
            type: 'legacy',
            gasLimit: gasLimitHex,
            gasPrice: fromIntegerString(gasPrice).toHex(),
        };
    }

    throw new Error('Fee information is missing for the transaction.');
};

export const buildClaimTransactionReview = ({
    unsignedTransaction,
    selectedFee,
    rewards,
    selectedFeeLevel,
}: BuildClaimTransactionReviewParams): BuildClaimTransactionReviewResult => {
    const fee = parseEvmFeeHex(selectedFee) ?? getUnsignedClaimTransactionFee(unsignedTransaction);

    assertRewardsMatchClaimCalldata({ data: unsignedTransaction.data, rewards });

    return {
        ...buildClaimReviewState({
            data: unsignedTransaction.data,
            contractAddress: unsignedTransaction.to,
            fee,
            rewards,
            selectedFeeLevel,
        }),
        transactionForSigning: getClaimTransactionForSigning({
            unsignedTransaction,
            fee,
        }),
    };
};
