import { prepareEthereumTransaction } from './prepareEthereumTransaction';

const fixtures = [
    {
        description: 'regular',
        txInfo: {
            to: '0x1f815D67006163E502b8eD4947C91ad0A62De24e',
            amount: '1',
            chainId: 1,
            nonce: '2',
            gasLimit: '21000',
            gasPrice: '1',
            data: 'deadbeef',
        },
        result: {
            to: '0x1f815D67006163E502b8eD4947C91ad0A62De24e',
            value: '0xde0b6b3a7640000',
            chainId: 1,
            nonce: '0x2',
            gasLimit: '0x5208',
            gasPrice: '0x3b9aca00',
            data: '0xdeadbeef',
        },
    },
    {
        // https://eth.trezor.io/tx/0xdcaf3eba690a3cdbad8c2926a8f5a95cd20003c5ba2aace91d8c5fe8048e395b
        description: 'erc20',
        txInfo: {
            token: {
                standard: 'ERC20' as const,
                symbol: 'gnt',
                decimals: 18,
                contract: '0xa74476443119A942dE498590Fe1f2454d7D4aC0d',
                name: 'GNT',
            },
            to: '0xA6ABB480640d6D27D2FB314196D94463ceDcB31e',
            amount: '0.005',
            chainId: 1,
            nonce: '11',
            gasLimit: '200000',
            gasPrice: '5',
        },
        result: {
            to: '0xa74476443119A942dE498590Fe1f2454d7D4aC0d',
            value: '0x00',
            chainId: 1,
            nonce: '0xb',
            gasLimit: '0x30d40',
            gasPrice: '0x12a05f200',
            data: '0xa9059cbb000000000000000000000000A6ABB480640d6D27D2FB314196D94463ceDcB31e0000000000000000000000000000000000000000000000000011c37937e08000',
        },
    },
    {
        description: 'regular with eip1559 fees',
        txInfo: {
            to: '0x1f815D67006163E502b8eD4947C91ad0A62De24e',
            amount: '1',
            chainId: 1,
            nonce: '2',
            gasLimit: '21000',
            gasPrice: '1',
            data: 'deadbeef',
            maxFeePerGas: '1',
            maxPriorityFeePerGas: '0.5',
        },
        result: {
            to: '0x1f815D67006163E502b8eD4947C91ad0A62De24e',
            value: '0xde0b6b3a7640000',
            chainId: 1,
            nonce: '0x2',
            gasLimit: '0x5208',
            gasPrice: undefined,
            data: '0xdeadbeef',
            maxFeePerGas: '0x3b9aca00',
            maxPriorityFeePerGas: '0x1dcd6500',
        },
    },
    {
        description: 'erc20 with eip1559 fees',
        txInfo: {
            token: {
                standard: 'ERC20' as const,
                symbol: 'gnt',
                decimals: 18,
                contract: '0xa74476443119A942dE498590Fe1f2454d7D4aC0d',
                name: 'GNT',
            },
            to: '0xA6ABB480640d6D27D2FB314196D94463ceDcB31e',
            amount: '0.005',
            chainId: 1,
            nonce: '11',
            gasLimit: '200000',
            gasPrice: '5',
            maxFeePerGas: '1',
            maxPriorityFeePerGas: '0.5',
        },
        result: {
            to: '0xa74476443119A942dE498590Fe1f2454d7D4aC0d',
            value: '0x00',
            chainId: 1,
            nonce: '0xb',
            gasLimit: '0x30d40',
            gasPrice: undefined,
            data: '0xa9059cbb000000000000000000000000A6ABB480640d6D27D2FB314196D94463ceDcB31e0000000000000000000000000000000000000000000000000011c37937e08000',
            maxFeePerGas: '0x3b9aca00',
            maxPriorityFeePerGas: '0x1dcd6500',
        },
    },
    {
        description: 'bep20 with eip1559 fees',
        txInfo: {
            token: {
                standard: 'BEP20' as const,
                symbol: 'ETH',
                decimals: 18,
                contract: '0x2170Ed0880ac9A755fd29B2688956BD959F933F8',
                name: 'Binance-Peg Ethereum Token',
            },
            to: '0xA6ABB480640d6D27D2FB314196D94463ceDcB31e',
            amount: '0.005',
            chainId: 1,
            nonce: '11',
            gasLimit: '200000',
            gasPrice: '5',
            maxFeePerGas: '1',
            maxPriorityFeePerGas: '0.5',
        },
        result: {
            to: '0x2170Ed0880ac9A755fd29B2688956BD959F933F8',
            value: '0x00',
            chainId: 1,
            nonce: '0xb',
            gasLimit: '0x30d40',
            gasPrice: undefined,
            data: '0xa9059cbb000000000000000000000000A6ABB480640d6D27D2FB314196D94463ceDcB31e0000000000000000000000000000000000000000000000000011c37937e08000',
            maxFeePerGas: '0x3b9aca00',
            maxPriorityFeePerGas: '0x1dcd6500',
        },
    },
];

describe(prepareEthereumTransaction.name, () => {
    fixtures.forEach(fixture => {
        it(fixture.description, () => {
            expect(prepareEthereumTransaction(fixture.txInfo)).toEqual(fixture.result);
        });
    });
});
