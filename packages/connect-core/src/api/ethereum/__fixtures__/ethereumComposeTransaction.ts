export const composeOutput = [
    {
        description: 'Legacy fee, no token, tx should pass',
        input: {
            availableBalance: '1000000000000000000',
            output: { type: 'payment' as const, address: 'A', amount: '1' },
            feeLevel: { label: 'normal' as const, feePerUnit: '10', feeLimit: '21000', blocks: -1 },
            token: undefined,
        },
        result: {
            max: undefined,
            bytes: 0,
            fee: '210000000000000',
            feeLimit: '21000',
            feePerByte: '10',
            inputs: [],
            maxFeePerGas: undefined,
            maxPriorityFeePerGas: undefined,
            outputs: [
                {
                    address: 'A',
                    amount: '1',
                    script_type: 'PAYTOADDRESS',
                },
            ],
            outputsPermutation: [0],
            token: undefined,
            totalSpent: '210000000000001',
            type: 'final',
        },
    },
    {
        description: 'Legacy fee, no token, balance is not enough',
        input: {
            availableBalance: '1000',
            output: { type: 'payment' as const, address: 'A', amount: '1' },
            feeLevel: { label: 'normal' as const, feePerUnit: '10', feeLimit: '21000', blocks: -1 },
            token: undefined,
        },
        result: {
            type: 'error',
            error: 'AMOUNT_NOT_ENOUGH_CURRENCY_FEE',
        },
    },
    {
        description: 'Legacy fee, token transfer,  tx should pass',
        input: {
            availableBalance: '1000000000000000000',
            output: { type: 'payment' as const, address: 'A', amount: '1' },
            feeLevel: { label: 'normal' as const, feePerUnit: '10', feeLimit: '21000', blocks: -1 },
            token: {
                standard: 'ERC20' as const,
                contract: '0x123',
                symbol: 'test',
                decimals: 18,
                balance: '100',
            },
        },
        result: {
            max: undefined,
            bytes: 0,
            fee: '210000000000000',
            feeLimit: '21000',
            feePerByte: '10',
            inputs: [],
            maxFeePerGas: undefined,
            maxPriorityFeePerGas: undefined,
            outputs: [
                {
                    address: 'A',
                    amount: '1',
                    script_type: 'PAYTOADDRESS',
                },
            ],
            outputsPermutation: [0],
            token: {
                standard: 'ERC20' as const,
                contract: '0x123',
                symbol: 'test',
                decimals: 18,
                balance: '100',
            },
            totalSpent: '1',
            type: 'final',
        },
    },
    {
        description: 'Legacy fee, token transfer, ETH balance insufficient for gas fees',
        input: {
            availableBalance: '100000',
            output: { type: 'payment' as const, address: 'A', amount: '101' },
            feeLevel: { label: 'normal' as const, feePerUnit: '10', feeLimit: '21000', blocks: -1 },
            token: {
                standard: 'ERC20' as const,
                contract: '0x123',
                symbol: 'test',
                decimals: 18,
                balance: '1',
            },
        },
        result: {
            type: 'error',
            error: 'AMOUNT_NOT_ENOUGH_CURRENCY_FEE_WITH_ETH_AMOUNT',
        },
    },
    {
        description: 'Eip1559 fee, no token, tx should pass',
        input: {
            availableBalance: '1000000000000000000',
            output: { type: 'payment' as const, address: 'A', amount: '1' },
            feeLevel: {
                label: 'low' as const,
                feeLimit: '21000',
                feePerUnit: '0',
                maxFeePerGas: '1.191416838',
                maxPriorityFeePerGas: '0.7946902',
                blocks: -1,
            },
            token: undefined,
        },
        result: {
            max: undefined,
            bytes: 0,
            fee: '25019753598000',
            feeLimit: '21000',
            feePerByte: '0',
            inputs: [],
            maxFeePerGas: '1.191416838',
            maxPriorityFeePerGas: '0.7946902',
            outputs: [
                {
                    address: 'A',
                    amount: '1',
                    script_type: 'PAYTOADDRESS',
                },
            ],
            outputsPermutation: [0],
            token: undefined,
            totalSpent: '25019753598001',
            type: 'final',
        },
    },
    {
        description: 'Eip1559 fee, no token, ETH balance insufficient for gas fees',
        input: {
            availableBalance: '1000',
            output: { type: 'payment' as const, address: 'A', amount: '1' },
            feeLevel: {
                label: 'low' as const,
                feeLimit: '21000',
                feePerUnit: '0',
                maxFeePerGas: '1.191416838',
                maxPriorityFeePerGas: '0.7946902',
                blocks: -1,
            },
            token: undefined,
        },
        result: {
            type: 'error',
            error: 'AMOUNT_NOT_ENOUGH_CURRENCY_FEE',
        },
    },
    {
        description: 'Eip1559 fee, token transfer, should pass',
        input: {
            availableBalance: '1000000000000000000',
            output: { type: 'payment' as const, address: 'A', amount: '1' },
            feeLevel: {
                label: 'low' as const,
                feeLimit: '21000',
                feePerUnit: '0',
                maxFeePerGas: '1.191416838',
                maxPriorityFeePerGas: '0.7946902',
                blocks: -1,
            },
            token: {
                standard: 'ERC20' as const,
                contract: '0x123',
                symbol: 'test',
                decimals: 18,
                balance: '100',
            },
        },
        result: {
            max: undefined,
            bytes: 0,
            fee: '25019753598000',
            feeLimit: '21000',
            feePerByte: '0',
            inputs: [],
            maxFeePerGas: '1.191416838',
            maxPriorityFeePerGas: '0.7946902',
            outputs: [
                {
                    address: 'A',
                    amount: '1',
                    script_type: 'PAYTOADDRESS',
                },
            ],
            outputsPermutation: [0],
            token: {
                standard: 'ERC20' as const,
                contract: '0x123',
                symbol: 'test',
                decimals: 18,
                balance: '100',
            },
            totalSpent: '1',
            type: 'final',
        },
    },
    {
        description:
            'Eip1559 fee, send max, no token, predefined level raises maxPriorityFeePerGas to maxFeePerGas',
        input: {
            availableBalance: '1000000000000000000',
            output: { type: 'send-max' as const, address: 'A' },
            feeLevel: {
                label: 'low' as const,
                feeLimit: '21000',
                feePerUnit: '0',
                maxFeePerGas: '1.191416838',
                maxPriorityFeePerGas: '0.7946902',
                blocks: -1,
            },
            token: undefined,
        },
        result: {
            max: '999974980246402000',
            bytes: 0,
            fee: '25019753598000',
            feeLimit: '21000',
            feePerByte: '0',
            inputs: [],
            maxFeePerGas: '1.191416838',
            maxPriorityFeePerGas: '1.191416838',
            outputs: [
                {
                    address: 'A',
                    amount: '999974980246402000',
                    script_type: 'PAYTOADDRESS',
                },
            ],
            outputsPermutation: [0],
            token: undefined,
            totalSpent: '1000000000000000000',
            type: 'final',
        },
    },
    {
        description:
            'Eip1559 fee, send max, no token, custom level keeps maxPriorityFeePerGas unchanged',
        input: {
            availableBalance: '1000000000000000000',
            output: { type: 'send-max' as const, address: 'A' },
            feeLevel: {
                label: 'custom' as const,
                feeLimit: '21000',
                feePerUnit: '0',
                maxFeePerGas: '1.191416838',
                maxPriorityFeePerGas: '0.7946902',
                blocks: -1,
            },
            token: undefined,
        },
        result: {
            max: '999974980246402000',
            bytes: 0,
            fee: '25019753598000',
            feeLimit: '21000',
            feePerByte: '0',
            inputs: [],
            maxFeePerGas: '1.191416838',
            maxPriorityFeePerGas: '0.7946902',
            outputs: [
                {
                    address: 'A',
                    amount: '999974980246402000',
                    script_type: 'PAYTOADDRESS',
                },
            ],
            outputsPermutation: [0],
            token: undefined,
            totalSpent: '1000000000000000000',
            type: 'final',
        },
    },
    {
        description: 'Eip1559 fee, send max, token transfer, maxPriorityFeePerGas stays unchanged',
        input: {
            availableBalance: '1000000000000000000',
            output: { type: 'send-max' as const, address: 'A' },
            feeLevel: {
                label: 'low' as const,
                feeLimit: '21000',
                feePerUnit: '0',
                maxFeePerGas: '1.191416838',
                maxPriorityFeePerGas: '0.7946902',
                blocks: -1,
            },
            token: {
                standard: 'ERC20' as const,
                contract: '0x123',
                symbol: 'test',
                decimals: 18,
                balance: '100',
            },
        },
        result: {
            max: '100000000000000000000',
            bytes: 0,
            fee: '25019753598000',
            feeLimit: '21000',
            feePerByte: '0',
            inputs: [],
            maxFeePerGas: '1.191416838',
            maxPriorityFeePerGas: '0.7946902',
            outputs: [
                {
                    address: 'A',
                    amount: '100000000000000000000',
                    script_type: 'PAYTOADDRESS',
                },
            ],
            outputsPermutation: [0],
            token: {
                standard: 'ERC20' as const,
                contract: '0x123',
                symbol: 'test',
                decimals: 18,
                balance: '100',
            },
            totalSpent: '100000000000000000000',
            type: 'final',
        },
    },
    {
        description: 'Eip1559 fee, token transfer, balance is not enough',
        input: {
            availableBalance: '1000',
            output: { type: 'payment' as const, address: 'A', amount: '1' },
            feeLevel: {
                label: 'low' as const,
                feeLimit: '21000',
                feePerUnit: '0',
                maxFeePerGas: '1.191416838',
                maxPriorityFeePerGas: '0.7946902',
                blocks: -1,
            },
            token: {
                standard: 'ERC20' as const,
                contract: '0x123',
                symbol: 'test',
                decimals: 18,
                balance: '100',
            },
        },
        result: {
            error: 'AMOUNT_NOT_ENOUGH_CURRENCY_FEE_WITH_ETH_AMOUNT',
            type: 'error',
        },
    },
];

export const transaction = [
    {
        description: 'regular',
        params: {
            output: {
                address: '0x1f815D67006163E502b8eD4947C91ad0A62De24e',
                amount: '1000000000000000000',
            },
            feeLevels: [
                { label: 'normal' as const, feePerUnit: '1', feeLimit: '21000', blocks: -1 },
            ],
            data: 'deadbeef',
        },
        result: {
            to: '0x1f815D67006163E502b8eD4947C91ad0A62De24e',
            value: '0xde0b6b3a7640000',
            gasLimit: '0x5208',
            gasPrice: '0x3b9aca00',
            data: 'deadbeef',
        },
    },
    {
        // https://eth.trezor.io/tx/0xdcaf3eba690a3cdbad8c2926a8f5a95cd20003c5ba2aace91d8c5fe8048e395b
        description: 'erc20',
        params: {
            token: {
                standard: 'ERC20' as const,
                symbol: 'gnt',
                decimals: 18,
                contract: '0xa74476443119A942dE498590Fe1f2454d7D4aC0d',
                name: 'GNT',
            },
            output: {
                address: '0xA6ABB480640d6D27D2FB314196D94463ceDcB31e',
                amount: '5000000000000000',
            },
            feeLevels: [
                { label: 'normal' as const, feePerUnit: '5', feeLimit: '200000', blocks: -1 },
            ],
        },
        result: {
            to: '0xa74476443119A942dE498590Fe1f2454d7D4aC0d',
            value: '0x00',
            gasLimit: '0x30d40',
            gasPrice: '0x12a05f200',
            data: '0xa9059cbb000000000000000000000000A6ABB480640d6D27D2FB314196D94463ceDcB31e0000000000000000000000000000000000000000000000000011c37937e08000',
        },
    },
    {
        description: 'regular with eip1559 fees',
        params: {
            output: {
                address: '0x1f815D67006163E502b8eD4947C91ad0A62De24e',
                amount: '1000000000000000000',
            },
            feeLevels: [
                {
                    label: 'normal' as const,
                    feePerUnit: '1',
                    feeLimit: '21000',
                    maxFeePerGas: '1',
                    maxPriorityFeePerGas: '0.5',
                    blocks: -1,
                },
            ],
            data: 'deadbeef',
        },
        result: {
            to: '0x1f815D67006163E502b8eD4947C91ad0A62De24e',
            value: '0xde0b6b3a7640000',
            gasLimit: '0x5208',
            data: 'deadbeef',
            maxFeePerGas: '0x3b9aca00',
            maxPriorityFeePerGas: '0x1dcd6500',
        },
    },
    {
        description: 'erc20 with eip1559 fees',
        params: {
            token: {
                standard: 'ERC20' as const,
                symbol: 'gnt',
                decimals: 18,
                contract: '0xa74476443119A942dE498590Fe1f2454d7D4aC0d',
                name: 'GNT',
            },
            output: {
                address: '0xA6ABB480640d6D27D2FB314196D94463ceDcB31e',
                amount: '5000000000000000',
            },
            feeLevels: [
                {
                    label: 'normal' as const,
                    feePerUnit: '5',
                    feeLimit: '200000',
                    maxFeePerGas: '1',
                    maxPriorityFeePerGas: '0.5',
                    blocks: -1,
                },
            ],
        },
        result: {
            to: '0xa74476443119A942dE498590Fe1f2454d7D4aC0d',
            value: '0x00',
            gasLimit: '0x30d40',
            data: '0xa9059cbb000000000000000000000000A6ABB480640d6D27D2FB314196D94463ceDcB31e0000000000000000000000000000000000000000000000000011c37937e08000',
            maxFeePerGas: '0x3b9aca00',
            maxPriorityFeePerGas: '0x1dcd6500',
        },
    },
    {
        description: 'bep20 with eip1559 fees',
        params: {
            token: {
                standard: 'BEP20' as const,
                symbol: 'ETH',
                decimals: 18,
                contract: '0x2170Ed0880ac9A755fd29B2688956BD959F933F8',
                name: 'Binance-Peg Ethereum Token',
            },
            output: {
                address: '0xA6ABB480640d6D27D2FB314196D94463ceDcB31e',
                amount: '5000000000000000',
            },
            feeLevels: [
                {
                    label: 'normal' as const,
                    feePerUnit: '5',
                    feeLimit: '200000',
                    maxFeePerGas: '1',
                    maxPriorityFeePerGas: '0.5',
                    blocks: -1,
                },
            ],
        },
        result: {
            to: '0x2170Ed0880ac9A755fd29B2688956BD959F933F8',
            value: '0x00',
            gasLimit: '0x30d40',
            data: '0xa9059cbb000000000000000000000000A6ABB480640d6D27D2FB314196D94463ceDcB31e0000000000000000000000000000000000000000000000000011c37937e08000',
            maxFeePerGas: '0x3b9aca00',
            maxPriorityFeePerGas: '0x1dcd6500',
        },
    },
];
