import type {
    PermissionRequest,
    SolanaTxTokenAccountInfo,
    TokenInfo,
} from '@trezor/connect-common';
import { SolanaSignTransaction as SolanaSignTransactionSchema } from '@trezor/connect-common';
import { ERRORS } from '@trezor/connect-common/src/constants';
import solana from '@trezor/network-solana/runtime';
import { Assert } from '@trezor/schema-utils';
import { BigNumber } from '@trezor/utils';

import type { MethodMessage } from '../../../core/AbstractMethod';
import { AbstractMethod } from '../../../core/AbstractMethod';
import { decodeSolanaTokenDefinition, getSolanaTokenDefinition } from '../solanaDefinitions';

type Params = {
    serializedTx: string;
    serialize: boolean;
    tokenAccountsInfos: SolanaTxTokenAccountInfo[];
};

// The amount of a token transfer is in the units of its token.
type TokenTransfer = { amount: string; token: TokenInfo };

export default class SolanaDescribeTransaction extends AbstractMethod<
    'solanaDescribeTransaction',
    Params
> {
    constructor(message: MethodMessage<'solanaDescribeTransaction'>) {
        const { payload } = message;

        // It describes the transaction as solanaSignTransaction is given it, so it takes its params.
        Assert(SolanaSignTransactionSchema, payload);

        super(message, {
            serializedTx: payload.serializedTx,
            serialize: !!payload.serialize,
            tokenAccountsInfos: payload.additionalInfo?.tokenAccountsInfos ?? [],
        });
        this.useDevice = false;
    }

    get requiredPermissions(): PermissionRequest[] {
        return [];
    }

    // The device knows a token by the definition solanaSignTransaction sends it, which is the one
    // of its first token account. Without the device, the definition is of the default version.
    private async getTokenDefinition(mint: string) {
        if (this.params.tokenAccountsInfos[0]?.tokenMint !== mint) return;

        const encodedDefinition = await getSolanaTokenDefinition({ mintAddress: mint });

        return encodedDefinition && decodeSolanaTokenDefinition(encodedDefinition);
    }

    async run() {
        const { serializedTx, serialize, tokenAccountsInfos } = this.params;
        const { getDecompiledMessage } = await solana();
        const decompiledMessage = getDecompiledMessage(serializedTx, serialize);
        if (!decompiledMessage) {
            throw ERRORS.TypedError('Runtime', 'Transaction cannot be decoded offline');
        }

        const { message, baseFee, priorityFee, computeUnitPrice, computeUnitLimit, instructions } =
            decompiledMessage;
        const outputs = [];
        let solAmount = new BigNumber(0);
        let hasSolTransfer = false;
        let rent = new BigNumber(0);
        let tokenTransfer: TokenTransfer | undefined;
        for (const instruction of instructions) {
            const { type, parsed } = instruction;

            switch (type) {
                case 'transfer-sol': {
                    outputs.push({
                        address: parsed.accounts.destination.address,
                        amount: parsed.data.amount.toString(),
                        script_type: 'PAYTOADDRESS' as const,
                    });
                    solAmount = solAmount.plus(parsed.data.amount.toString());
                    hasSolTransfer = true;
                    break;
                }
                case 'create-account': {
                    outputs.push({
                        address: parsed.accounts.newAccount.address,
                        amount: parsed.data.lamports.toString(),
                        script_type: 'PAYTOADDRESS' as const,
                    });
                    rent = rent.plus(parsed.data.lamports.toString());
                    break;
                }
                case 'transfer-checked': {
                    if (tokenTransfer) {
                        throw ERRORS.TypedError(
                            'Runtime',
                            'Multiple token transfers in a single transaction are not supported',
                        );
                    }
                    const destinationATA = parsed.accounts.destination.address;
                    const tokenAccountInfo = tokenAccountsInfos.find(
                        accountInfo =>
                            accountInfo.tokenAccount === destinationATA &&
                            accountInfo.tokenMint === parsed.accounts.mint.address,
                    );
                    const amount = parsed.data.amount.toString();
                    outputs.push({
                        address: tokenAccountInfo?.baseAddress || destinationATA,
                        amount,
                        script_type: 'PAYTOADDRESS' as const,
                    });
                    tokenTransfer = {
                        amount,
                        token: {
                            standard: 'SPL',
                            contract: parsed.accounts.mint.address,
                            decimals: parsed.data.decimals,
                            symbol: tokenAccountInfo?.symbol,
                        },
                    };
                    break;
                }
                case 'other':
                default:
                    break;
            }
        }
        if (outputs.length === 0) {
            throw ERRORS.TypedError('Runtime', 'No outputs decoded');
        }
        // The amount spent by a token transfer is in the units of its token, which the lamports
        // of a SOL transfer cannot be added to.
        if (tokenTransfer && hasSolTransfer) {
            throw ERRORS.TypedError(
                'Runtime',
                'SOL and token transfers in a single transaction are not supported',
            );
        }

        const fee = baseFee.plus(priorityFee);
        const tokenDefinition =
            tokenTransfer && (await this.getTokenDefinition(tokenTransfer.token.contract));

        return {
            type: 'final' as const,
            inputs: [],
            outputsPermutation: Array.from(outputs.keys()),
            outputs,
            // The fee and rent of a token transfer are paid in SOL.
            totalSpent: tokenTransfer?.amount ?? solAmount.plus(rent).plus(fee).toString(),
            fee: fee.toString(),
            feePerByte: (computeUnitPrice ?? 0n).toString(),
            feeLimit: (computeUnitLimit ?? 0).toString(),
            bytes: 0,
            max: undefined,
            isTokenKnown: !!tokenDefinition,
            // The device shows a known token by the symbol of its definition.
            token: tokenTransfer && {
                ...tokenTransfer.token,
                symbol: tokenDefinition?.symbol ?? tokenTransfer.token.symbol,
            },
            // Countdown for blockhash-constrained transactions
            createdTimestamp:
                'blockhash' in message.lifetimeConstraint ? new Date().getTime() : undefined,
        };
    }
}
