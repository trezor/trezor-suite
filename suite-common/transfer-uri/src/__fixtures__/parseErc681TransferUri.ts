import { asNetworkSymbol } from '@trezor/network-module-types';

import { type Erc681TransferInfo } from '../parseErc681TransferUri';

type ParseErc681TransferUriFixture = {
    description: string;
    uri: string;
    result: Erc681TransferInfo | null;
};

export const parseErc681TransferUri: ParseErc681TransferUriFixture[] = [
    {
        description: 'should parse ERC-681 token transfer URI without double slash',
        uri: 'ethereum:0x89205a3a3b2a69de6dbf7f01ed13b2108b2c43e7/transfer?address=0x8e23ee67d1332ad560396262c48ffbb01f93d052&uint256=1',
        result: {
            contractAddress: '0x89205a3a3b2a69de6dbf7f01ed13b2108b2c43e7',
            recipientAddress: '0x8e23ee67d1332ad560396262c48ffbb01f93d052',
            tokenAmount: '1',
        },
    },
    {
        description: 'should parse ERC-681 token transfer URI with double slash',
        uri: 'ethereum://0x89205a3a3b2a69de6dbf7f01ed13b2108b2c43e7/transfer?address=0x8e23ee67d1332ad560396262c48ffbb01f93d052&uint256=1000000',
        result: {
            contractAddress: '0x89205a3a3b2a69de6dbf7f01ed13b2108b2c43e7',
            recipientAddress: '0x8e23ee67d1332ad560396262c48ffbb01f93d052',
            tokenAmount: '1000000',
        },
    },
    {
        description: 'should parse ERC-681 URI with large uint256 amount',
        uri: 'ethereum:0x89205a3a3b2a69de6dbf7f01ed13b2108b2c43e7/transfer?address=0x8e23ee67d1332ad560396262c48ffbb01f93d052&uint256=1000000000000000000',
        result: {
            contractAddress: '0x89205a3a3b2a69de6dbf7f01ed13b2108b2c43e7',
            recipientAddress: '0x8e23ee67d1332ad560396262c48ffbb01f93d052',
            tokenAmount: '1000000000000000000',
        },
    },
    {
        description: 'should parse ERC-681 URI with tokenAmount omitted',
        uri: 'ethereum:0x89205a3a3b2a69de6dbf7f01ed13b2108b2c43e7/transfer?address=0x8e23ee67d1332ad560396262c48ffbb01f93d052',
        result: {
            contractAddress: '0x89205a3a3b2a69de6dbf7f01ed13b2108b2c43e7',
            recipientAddress: '0x8e23ee67d1332ad560396262c48ffbb01f93d052',
            tokenAmount: undefined,
        },
    },
    {
        description: 'should return null for ERC-681 URI missing address parameter',
        uri: 'ethereum:0x89205a3a3b2a69de6dbf7f01ed13b2108b2c43e7/transfer?uint256=1000000',
        result: null,
    },
    {
        description: 'should return null for non-transfer function',
        uri: 'ethereum:0x89205a3a3b2a69de6dbf7f01ed13b2108b2c43e7/approve?address=0x8e23ee67d1332ad560396262c48ffbb01f93d052&uint256=1',
        result: null,
    },
    {
        description: 'should convert the value of a plain transfer to ETH',
        uri: 'ethereum:0x8e23ee67d1332ad560396262c48ffbb01f93d052?value=1000000000000000000',
        result: {
            recipientAddress: '0x8e23ee67d1332ad560396262c48ffbb01f93d052',
            amount: '1',
        },
    },
    {
        description:
            'should convert the value of a plain transfer with @chainId, ignoring gas parameters',
        uri: 'ethereum:0x8e23ee67d1332ad560396262c48ffbb01f93d052@8453?value=1500000000000000000&gas=21000&gasPrice=5',
        result: {
            recipientAddress: '0x8e23ee67d1332ad560396262c48ffbb01f93d052',
            amount: '1.5',
            networkSymbol: asNetworkSymbol('base'),
        },
    },
    {
        description: 'should keep the label next to a value',
        uri: 'ethereum:0x8e23ee67d1332ad560396262c48ffbb01f93d052?value=1000000000000000000&label=Bob',
        result: {
            recipientAddress: '0x8e23ee67d1332ad560396262c48ffbb01f93d052',
            amount: '1',
            label: 'Bob',
        },
    },
    {
        description: 'should parse the BIP-321 amount of a plain transfer',
        uri: 'ethereum:0x8e23ee67d1332ad560396262c48ffbb01f93d052@1?amount=1.5&label=Bob',
        result: {
            recipientAddress: '0x8e23ee67d1332ad560396262c48ffbb01f93d052',
            amount: '1.5',
            label: 'Bob',
            networkSymbol: asNetworkSymbol('eth'),
        },
    },
    {
        description: 'should convert a value in scientific notation',
        uri: 'ethereum:0x8e23ee67d1332ad560396262c48ffbb01f93d052@1?value=2.014e18',
        result: {
            recipientAddress: '0x8e23ee67d1332ad560396262c48ffbb01f93d052',
            amount: '2.014',
            networkSymbol: asNetworkSymbol('eth'),
        },
    },
    {
        description: 'should convert one wei exactly',
        uri: 'ethereum:0x8e23ee67d1332ad560396262c48ffbb01f93d052@1?value=1',
        result: {
            recipientAddress: '0x8e23ee67d1332ad560396262c48ffbb01f93d052',
            amount: '0.000000000000000001',
            networkSymbol: asNetworkSymbol('eth'),
        },
    },
    {
        description: 'should convert the largest uint256 value exactly',
        uri: 'ethereum:0x8e23ee67d1332ad560396262c48ffbb01f93d052@1?value=115792089237316195423570985008687907853269984665640564039457584007913129639935',
        result: {
            recipientAddress: '0x8e23ee67d1332ad560396262c48ffbb01f93d052',
            amount: '115792089237316195423570985008687907853269984665640564039457.584007913129639935',
            networkSymbol: asNetworkSymbol('eth'),
        },
    },
    {
        description: 'should return null for a zero value',
        uri: 'ethereum:0x8e23ee67d1332ad560396262c48ffbb01f93d052@1?value=0',
        result: null,
    },
    {
        description: 'should return null for a value that is not a number',
        uri: 'ethereum:0x8e23ee67d1332ad560396262c48ffbb01f93d052@1?value=abc',
        result: null,
    },
    {
        description: 'should return null for a value that is not a whole number of wei',
        uri: 'ethereum:0x8e23ee67d1332ad560396262c48ffbb01f93d052@1?value=1.5',
        result: null,
    },
    {
        description: 'should return null for a value with an absurd exponent',
        uri: 'ethereum:0x8e23ee67d1332ad560396262c48ffbb01f93d052@1?value=1e999999999',
        result: null,
    },
    {
        description: 'should return null for invalid contract address',
        uri: 'ethereum:notanaddress/transfer?address=0x8e23ee67d1332ad560396262c48ffbb01f93d052&uint256=1',
        result: null,
    },
    {
        description: 'should return null for invalid recipient address',
        uri: 'ethereum:0x89205a3a3b2a69de6dbf7f01ed13b2108b2c43e7/transfer?address=notanaddress&uint256=1',
        result: null,
    },
    {
        description: 'should return null for non-integer uint256 value',
        uri: 'ethereum:0x89205a3a3b2a69de6dbf7f01ed13b2108b2c43e7/transfer?address=0x8e23ee67d1332ad560396262c48ffbb01f93d052&uint256=1.5',
        result: null,
    },
    {
        description: 'should parse ERC-681 URI with @chainId suffix (no double slash)',
        uri: 'ethereum:0x89205a3a3b2a69de6dbf7f01ed13b2108b2c43e7@1/transfer?address=0x8e23ee67d1332ad560396262c48ffbb01f93d052&uint256=1000000',
        result: {
            contractAddress: '0x89205a3a3b2a69de6dbf7f01ed13b2108b2c43e7',
            recipientAddress: '0x8e23ee67d1332ad560396262c48ffbb01f93d052',
            tokenAmount: '1000000',
            networkSymbol: asNetworkSymbol('eth'),
        },
    },
    {
        description: 'should parse ERC-681 URI with @chainId suffix (double slash)',
        uri: 'ethereum://0x89205a3a3b2a69de6dbf7f01ed13b2108b2c43e7@137/transfer?address=0x8e23ee67d1332ad560396262c48ffbb01f93d052&uint256=500000',
        result: {
            contractAddress: '0x89205a3a3b2a69de6dbf7f01ed13b2108b2c43e7',
            recipientAddress: '0x8e23ee67d1332ad560396262c48ffbb01f93d052',
            tokenAmount: '500000',
            networkSymbol: asNetworkSymbol('pol'),
        },
    },
    {
        description: 'should parse ERC-681 URI with @chainId suffix - receiving ETH, no token',
        uri: 'ethereum:0x8e23ee67d1332ad560396262c48ffbb01f93d052@8453',
        result: {
            recipientAddress: '0x8e23ee67d1332ad560396262c48ffbb01f93d052',
            networkSymbol: asNetworkSymbol('base'),
        },
    },
    {
        description:
            'should parse ERC-681 URI with @chainId suffix - receiving ETH, no token (double slash)',
        uri: 'ethereum://0x8e23ee67d1332ad560396262c48ffbb01f93d052@8453',
        result: {
            recipientAddress: '0x8e23ee67d1332ad560396262c48ffbb01f93d052',
            networkSymbol: asNetworkSymbol('base'),
        },
    },
    {
        description: 'should parse ERC-681 URI - plain ETH mainnet',
        uri: 'ethereum://0x8e23ee67d1332ad560396262c48ffbb01f93d052',
        result: {
            recipientAddress: '0x8e23ee67d1332ad560396262c48ffbb01f93d052',
        },
    },
    {
        description: 'should return null for ERC-681 URI with unsupported @chainId',
        uri: 'ethereum:0x8e23ee67d1332ad560396262c48ffbb01f93d052@99999',
        result: null,
    },
    {
        description: 'should return null for unsupported @chainId with a value',
        uri: 'ethereum:0x8e23ee67d1332ad560396262c48ffbb01f93d052@99999?value=1000000000000000000',
        result: null,
    },
];
