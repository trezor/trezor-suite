import fetch from 'cross-fetch';

import type {
    EthereumDescribeTransaction as EthereumDescribeTransactionParams,
    TokenInfo,
} from '@trezor/connect-common';

import EthereumDescribeTransaction from './ethereumDescribeTransaction';
import {
    decodeEthereumDefinition,
    getEthereumTransactionDefinitions,
} from '../ethereumDefinitions';

jest.mock('cross-fetch');

jest.mock('../ethereumDefinitions', () => {
    const actual = jest.requireActual('../ethereumDefinitions');

    return {
        ...actual,
        getEthereumTransactionDefinitions: jest.fn(actual.getEthereumTransactionDefinitions),
        decodeEthereumDefinition: jest.fn(actual.decodeEthereumDefinition),
    };
});

const mockedFetch = fetch as jest.MockedFunction<typeof fetch>;

const describeTransaction = (
    transaction: EthereumDescribeTransactionParams['transaction'],
    tokens?: TokenInfo[],
) =>
    new EthereumDescribeTransaction({
        payload: {
            method: 'ethereumDescribeTransaction',
            path: "m/44'/60'/0'/0/0",
            transaction,
            tokens,
        },
    }).run();

describe('EthereumDescribeTransaction', () => {
    beforeEach(() => {
        mockedFetch.mockReset();
        mockedFetch.mockResolvedValue({ status: 404 } as Response);
    });

    it('describes an ether transfer without downloading definitions', async () => {
        await expect(
            describeTransaction({
                to: '0x7314e0f1c0e28474bdb6be3e2c3e0453255188f8',
                value: '0x0de0b6b3a7640000',
                gasPrice: '0x3b9aca00',
                gasLimit: '0x5208',
                nonce: '0x0',
                chainId: 1,
            }),
        ).resolves.toMatchObject({
            outputs: [
                {
                    address: '0x7314e0f1c0e28474bdb6be3e2c3e0453255188f8',
                    amount: '1000000000000000000',
                },
            ],
            fee: '21000000000000',
            feePerByte: '1',
            totalSpent: '1000021000000000000',
            nativeToken: { symbol: 'ETH' },
        });
        expect(mockedFetch).not.toHaveBeenCalled();
    });

    it('describes the fees of an EIP-1559 transaction in Gwei', async () => {
        await expect(
            describeTransaction({
                to: '0x7314e0f1c0e28474bdb6be3e2c3e0453255188f8',
                value: '0x0',
                maxFeePerGas: '0x77359400',
                maxPriorityFeePerGas: '0x3b9aca00',
                gasLimit: '0x5208',
                nonce: '0x0',
                chainId: 1,
            }),
        ).resolves.toMatchObject({
            fee: '42000000000000',
            feePerByte: '2',
            maxFeePerGas: '2',
            maxPriorityFeePerGas: '1',
            feeLimit: '21000',
            totalSpent: '42000000000000',
        });
    });

    describe('a token transfer', () => {
        const TOKEN_CONTRACT = '0x128cC466B61f542da60c70e3aA11c10e19B84EDB';
        const RECIPIENT = '0x000000000000000000000000000000000000abcd';
        const TRANSFER_AMOUNT = '1500000';
        const TRANSFER_DATA = `0xa9059cbb${RECIPIENT.slice(2).padStart(64, '0')}${BigInt(
            TRANSFER_AMOUNT,
        )
            .toString(16)
            .padStart(64, '0')}`;
        const accountToken: TokenInfo = {
            standard: 'ERC20',
            contract: TOKEN_CONTRACT.toLowerCase(),
            symbol: 'TKN',
            decimals: 6,
            balance: '5000000',
        };
        const transaction = {
            to: TOKEN_CONTRACT,
            value: '0x0',
            data: TRANSFER_DATA,
            gasPrice: '0x3b9aca00',
            gasLimit: '0xa410',
            nonce: '0x5',
            chainId: 1,
        };

        it('decodes a transfer of an account token without a definition', async () => {
            await expect(describeTransaction(transaction, [accountToken])).resolves.toMatchObject({
                outputs: [{ address: RECIPIENT, amount: TRANSFER_AMOUNT }],
                totalSpent: TRANSFER_AMOUNT,
                token: accountToken,
                isTokenKnown: false,
            });
        });

        it('accepts calldata without the 0x prefix', async () => {
            const described = await describeTransaction(
                { ...transaction, data: TRANSFER_DATA.slice(2) },
                [accountToken],
            );

            expect(described.token).toBe(accountToken);
        });

        it('names the token by its definition rather than by the account', async () => {
            jest.mocked(getEthereumTransactionDefinitions).mockResolvedValueOnce({});
            jest.mocked(decodeEthereumDefinition).mockReturnValueOnce({
                token: {
                    address: TOKEN_CONTRACT,
                    chain_id: 1,
                    decimals: 6,
                    name: 'Token',
                    symbol: 'DEF',
                },
            });

            await expect(describeTransaction(transaction, [accountToken])).resolves.toMatchObject({
                outputs: [{ address: RECIPIENT, amount: TRANSFER_AMOUNT }],
                token: { standard: 'ERC20', contract: TOKEN_CONTRACT, symbol: 'DEF' },
                isTokenKnown: true,
            });
        });

        it.each([
            ['the account does not hold the token', [], TRANSFER_DATA, '0x0'],
            ['the calldata is not a transfer', [accountToken], '0xdeadbeef', '0x0'],
            ['it also sends native value', [accountToken], TRANSFER_DATA, '0x1'],
        ])('describes a contract call when %s', async (_, tokens, data, value) => {
            const described = await describeTransaction({ ...transaction, data, value }, tokens);

            expect(described.outputs).toMatchObject([
                { address: TOKEN_CONTRACT, amount: BigInt(value).toString() },
            ]);
            expect(described.token).toBeUndefined();
        });
    });
});
