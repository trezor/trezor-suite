const contact = {
    pubkey: 'ab'.repeat(32),
    signature: 'cd'.repeat(64),
    name: 'Alice',
    mac: 'ef'.repeat(32),
};

const contactOutput = {
    address: '1BitcoinEaterAddressDontSendf59kuE',
    amount: '100000',
    contact,
};

const INVALID_CONTACT_OUTPUT = 'Contact can be only on an output with an address';
const INVALID_CONTACT_NAME = 'Contact name must be 1 to 32 printable ASCII characters';

export const validateTrezorOutputs = [
    {
        description: 'external output with explicit PAYTOADDRESS',
        params: [
            {
                address: '1BitcoinEaterAddressDontSendf59kuE',
                amount: '100000',
                script_type: 'PAYTOADDRESS',
            },
        ],
        result: [{ address: '1BitcoinEaterAddressDontSendf59kuE', script_type: 'PAYTOADDRESS' }],
    },
    {
        description: 'external output with missing script_type defaults to PAYTOADDRESS',
        params: [
            {
                address: '1BitcoinEaterAddressDontSendf59kuE',
                amount: '100000',
            },
        ],
        result: [{ address: '1BitcoinEaterAddressDontSendf59kuE', script_type: 'PAYTOADDRESS' }],
    },
    {
        description: 'change output with address_n infers script_type from path',
        params: [
            {
                address_n: "m/44'/0'/0'/1/0",
                amount: '100000',
            },
        ],
        result: [{ script_type: 'PAYTOADDRESS' }],
    },
    {
        description: 'external output with PAYTOWITNESS throws',
        params: [
            {
                address: 'bc1qw508d6qejxtdg4y5r3zarvary0c5xw7kv8f3t4',
                amount: '100000',
                script_type: 'PAYTOWITNESS',
            },
        ],
        error: 'External output (with address) must use script_type PAYTOADDRESS',
    },
    {
        description: 'external output with PAYTOP2SHWITNESS throws',
        params: [
            {
                address: '1BitcoinEaterAddressDontSendf59kuE',
                amount: '100000',
                script_type: 'PAYTOP2SHWITNESS',
            },
        ],
        error: 'External output (with address) must use script_type PAYTOADDRESS',
    },
    {
        description: 'external output with PAYTOTAPROOT throws',
        params: [
            {
                address: 'bc1qw508d6qejxtdg4y5r3zarvary0c5xw7kv8f3t4',
                amount: '100000',
                script_type: 'PAYTOTAPROOT',
            },
        ],
        error: 'External output (with address) must use script_type PAYTOADDRESS',
    },
    {
        description: 'output with both address and address_n throws',
        params: [
            {
                address: '1BitcoinEaterAddressDontSendf59kuE',
                address_n: [0],
                amount: '100000',
                script_type: 'PAYTOADDRESS',
            },
        ],
        error: 'Cannot use address and address_n in one output',
    },
    {
        description: 'external output with invalid address throws',
        params: [
            {
                address: 'not-a-valid-bitcoin-address',
                amount: '100000',
                script_type: 'PAYTOADDRESS',
            },
        ],
        error: 'Invalid Bitcoin output address not-a-valid-bitcoin-address',
    },
    {
        description: 'non-string script_type throws at param validation',
        params: [
            {
                address: '1BitcoinEaterAddressDontSendf59kuE',
                amount: '100000',
                script_type: 0,
            },
        ],
        error: 'Parameter "script_type" has invalid type. "string" expected.',
    },
    {
        description: 'external output with a contact',
        params: [contactOutput],
        result: [{ ...contactOutput, script_type: 'PAYTOADDRESS' }],
    },
    {
        description: 'null contact, which is not sent to the device',
        params: [{ ...contactOutput, contact: null }],
        result: [{ contact: null }],
    },
    ...[
        ['that is not an object', 'Alice', 'Parameter "contact" has invalid type'],
        ['without fields', {}, 'Contact pubkey must be 32 bytes'],
        [
            'with a prefixed pubkey',
            { ...contact, pubkey: `0x${'ab'.repeat(31)}` },
            'Contact pubkey',
        ],
        ['with a compressed pubkey', { ...contact, pubkey: 'ab'.repeat(33) }, 'Contact pubkey'],
        ['without a signature', { ...contact, signature: undefined }, 'Contact signature'],
        ['with a short signature', { ...contact, signature: 'cd'.repeat(63) }, 'Contact signature'],
        ['without a name', { ...contact, name: undefined }, INVALID_CONTACT_NAME],
        ['without a mac', { ...contact, mac: undefined }, 'Contact mac must be 32 bytes'],
        ['with a short mac', { ...contact, mac: 'ef'.repeat(31) }, 'Contact mac'],
    ].map(([description, invalidContact, error]) => ({
        description: `contact ${description} throws`,
        params: [{ ...contactOutput, contact: invalidContact }],
        error,
    })),
    {
        description: 'contact on a change output throws',
        params: [{ address_n: "m/44'/0'/0'/1/0", amount: '100000', contact }],
        error: INVALID_CONTACT_OUTPUT,
    },
    {
        description: 'contact on an OP_RETURN output throws',
        params: [{ op_return_data: 'ab', amount: '0', script_type: 'PAYTOOPRETURN', contact }],
        error: INVALID_CONTACT_OUTPUT,
    },
    {
        description: 'contact on a multisig output throws',
        params: [{ ...contactOutput, multisig: { pubkeys: [], signatures: [], m: 1 } }],
        error: INVALID_CONTACT_OUTPUT,
    },
    {
        description: 'contact on an output of a payment request throws',
        params: [{ ...contactOutput, payment_req_index: 0 }],
        error: INVALID_CONTACT_OUTPUT,
    },
];
