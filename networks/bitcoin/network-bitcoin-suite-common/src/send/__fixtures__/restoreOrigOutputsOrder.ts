export const restoreOrigOutputsOrderFixtures = [
    {
        description: 'order not changed',
        outputs: [
            {
                address: 'ABCD',
                amount: '1',
            },
            {
                address_n: [],
                amount: '2',
            },
        ],
        origOutputs: [
            {
                type: 'payment',
                address: 'ABCD',
                amount: '1',
            },
            {
                type: 'change',
                address_n: [],
                amount: '2',
            },
        ],
        result: [
            {
                address: 'ABCD',
                amount: '1',
                orig_index: 0,
                orig_hash: 'txid',
            },
            {
                address_n: [],
                amount: '2',
                orig_index: 1,
                orig_hash: 'txid',
            },
        ],
    },
    {
        description: 'order not changed: change-output is removed',
        outputs: [
            {
                address: 'ABCD',
                amount: '1',
            },
        ],
        origOutputs: [
            {
                type: 'payment',
                address: 'ABCD',
                amount: '1',
            },
            {
                type: 'change',
                address_n: [],
                amount: '2',
            },
        ],
        result: [
            {
                address: 'ABCD',
                amount: '1',
                orig_index: 0,
                orig_hash: 'txid',
            },
        ],
    },
    {
        description:
            'order changed: change-output is added on index 0, two external outputs with the same address',
        outputs: [
            {
                address_n: [],
                amount: '2',
            },
            {
                address: 'ABCD',
                amount: '1',
            },
            {
                address: 'ABCD',
                amount: '3',
            },
        ],
        origOutputs: [
            {
                type: 'payment',
                address: 'ABCD',
                amount: '1',
            },
            {
                type: 'payment',
                address: 'ABCD',
                amount: '3',
            },
        ],
        result: [
            {
                address: 'ABCD',
                amount: '1',
                orig_index: 0,
                orig_hash: 'txid',
            },
            {
                address: 'ABCD',
                amount: '3',
                orig_index: 1,
                orig_hash: 'txid',
            },
            {
                address_n: [],
                amount: '2',
            },
        ],
    },
    {
        description: 'order changed: change-output removed from index 0',
        outputs: [
            {
                address: 'ABCD',
                amount: '1',
            },
        ],
        origOutputs: [
            {
                type: 'change',
                address_n: [],
                amount: '2',
            },
            {
                type: 'payment',
                address: 'ABCD',
                amount: '1',
            },
        ],
        result: [
            {
                address: 'ABCD',
                amount: '1',
                orig_index: 1,
                orig_hash: 'txid',
            },
        ],
    },
    {
        description: 'order changed: change-output added on last position',
        outputs: [
            {
                address: 'ABCD',
                amount: '1',
            },
            {
                address_n: [],
                amount: '2',
            },
        ],
        origOutputs: [
            {
                type: 'change',
                address_n: [],
                amount: '2',
            },
            {
                type: 'payment',
                address: 'ABCD',
                amount: '1',
            },
        ],
        result: [
            {
                address_n: [],
                amount: '2',
                orig_index: 0,
                orig_hash: 'txid',
            },
            {
                address: 'ABCD',
                amount: '1',
                orig_index: 1,
                orig_hash: 'txid',
            },
        ],
    },
    {
        description: 'order changed: chaotic outputs mix',
        outputs: [
            {
                script_type: 'PAYTOOPRETURN',
                op_return_data: 'AA',
                amount: '0',
            },
            {
                address: 'DCBA',
                amount: '3',
            },
            {
                address: 'ABCD',
                amount: '1',
            },
            {
                address: 'DEAD',
                amount: '4',
            },
            {
                address_n: [],
                amount: '2',
            },
        ],
        origOutputs: [
            {
                type: 'change',
                address_n: [],
                amount: '2',
            },
            {
                type: 'opreturn',
                dataHex: 'AA',
                dataAscii: 'AA',
            },
            {
                type: 'payment',
                address: 'ABCD',
                amount: '1',
            },
        ],
        result: [
            {
                address_n: [],
                amount: '2',
                orig_index: 0,
                orig_hash: 'txid',
            },
            {
                script_type: 'PAYTOOPRETURN',
                op_return_data: 'AA',
                amount: '0',
                orig_index: 1,
                orig_hash: 'txid',
            },
            {
                address: 'ABCD',
                amount: '1',
                orig_index: 2,
                orig_hash: 'txid',
            },
            {
                address: 'DCBA',
                amount: '3',
            },
            {
                address: 'DEAD',
                amount: '4',
            },
        ],
    },
];
