import type { PermissionRequest, TokenInfo } from '@trezor/connect-common';
import { EthereumDescribeTransaction as EthereumDescribeTransactionSchema } from '@trezor/connect-common';
import { ERRORS } from '@trezor/connect-common/src/constants';
import { Assert } from '@trezor/schema-utils';
import { BigNumber } from '@trezor/utils';

import type { MethodMessage } from '../../../core/AbstractMethod';
import { AbstractMethod } from '../../../core/AbstractMethod';
import { getEthereumNetwork } from '../../../data/coinInfo';
import { stripHexPrefix } from '../../../utils/formatUtils';
import { validatePath } from '../../../utils/pathUtils';
import { ERC20_TRANSFER, composeOutput } from '../ethereumComposeTx';
import {
    decodeEthereumDefinition,
    ethereumNetworkInfoFromDefinition,
    getEthereumTransactionDefinitions,
} from '../ethereumDefinitions';

type Params = Pick<EthereumDescribeTransactionSchema, 'transaction' | 'tokens'> & {
    path: number[];
};

const toGwei = (wei: string) => new BigNumber(wei).dividedBy(1e9).toString();

export default class EthereumDescribeTransaction extends AbstractMethod<
    'ethereumDescribeTransaction',
    Params
> {
    constructor(message: MethodMessage<'ethereumDescribeTransaction'>) {
        const { payload } = message;

        Assert(EthereumDescribeTransactionSchema, payload);

        super(message, {
            path: validatePath(payload.path, 3),
            transaction: payload.transaction,
            tokens: payload.tokens,
        });
        this.useDevice = false;
    }

    get requiredPermissions(): PermissionRequest[] {
        return [];
    }

    async run() {
        const { path, transaction, tokens } = this.params;
        // The definitions name the network of the chain and the token of an ERC-20 transfer.
        const definitions = await getEthereumTransactionDefinitions({ path, transaction });
        const decoded = definitions && decodeEthereumDefinition(definitions);
        const network = decoded?.network
            ? ethereumNetworkInfoFromDefinition(decoded.network)
            : getEthereumNetwork(path);

        const data = transaction.data && stripHexPrefix(transaction.data);
        let recipient = transaction.to!;
        let amount = new BigNumber(transaction.value);
        let token: TokenInfo | undefined;

        // ERC-20 transfer of a token with a definition, or else of a token of the account
        // TODO: consider refactoring to shared util package together with `suite-common/wallet-constants/src/sendForm.ts`
        const transferredToken: TokenInfo | undefined = decoded?.token
            ? { ...decoded.token, standard: 'ERC20', contract: decoded.token.address }
            : tokens?.find(t => t.contract.toLowerCase() === transaction.to?.toLowerCase());
        if (
            transaction.to &&
            data?.startsWith(ERC20_TRANSFER) &&
            amount.eq(0) &&
            transferredToken
        ) {
            recipient = '0x' + data.slice(32, 72);
            amount = new BigNumber(data.slice(72, 136), 16);
            token = transferredToken;
        }

        // The transfer composed at the fees of the transaction, with no balance to check.
        const composed = composeOutput({
            output: { type: 'payment', address: recipient, amount: amount.toString() },
            feeLevel: {
                label: 'custom',
                blocks: -1,
                feePerUnit: toGwei(transaction.gasPrice || transaction.maxFeePerGas!),
                maxFeePerGas: transaction.maxFeePerGas && toGwei(transaction.maxFeePerGas),
                maxPriorityFeePerGas:
                    transaction.maxPriorityFeePerGas && toGwei(transaction.maxPriorityFeePerGas),
                feeLimit: new BigNumber(transaction.gasLimit).toString(),
            },
            token,
        });
        if (composed.type !== 'final') {
            throw ERRORS.TypedError('Runtime', 'The transaction cannot be composed');
        }
        // The given transaction is the one to sign.
        const { transaction: _transaction, ...described } = composed;

        return {
            ...described,
            isTokenKnown: !!token && !!decoded?.token,
            nativeToken: network
                ? {
                      type: 'NATIVE',
                      standard: 'NATIVE',
                      contract: '',
                      name: network.name,
                      symbol: network.shortcut,
                      decimals: network.decimals,
                  }
                : undefined,
            network,
        };
    }
}
