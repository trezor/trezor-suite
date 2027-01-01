import addressJSON from '../../fixtures/staking/ada-address.json';
import utxosJSON from '../../fixtures/staking/ada-utxos.json';

const FIRST_ACCOUNT_DESCRIPTOR =
    '124ae1de317623ddc8fc91f3c0e67d01f519710df091bc13713548cf2e69d903e52877fc869c6128a63cedb64449499cc04ec2cd5e17f79f0909d96b7efb9046';
const isFirstAccount = (descriptor: string) => descriptor === FIRST_ACCOUNT_DESCRIPTOR;

/** The txid the mocked backend answers every broadcast with. */
export const ADA_BROADCAST_TXID =
    'f67d0ba095ab897c388c07f6911a70fb48ab4927652c7def353184eb3a4fe8a5';

/** The height the mocked backend reports; a transaction it indexes is in a block at it. */
export const ADA_BLOCK_HEIGHT = 12822637;

type BuildAdaStakingTxParams = {
    kind: 'stake_registration' | 'stake_delegation' | 'withdrawal' | 'governance_delegation';
    /** The lovelace the account's input carries. */
    inputAmount: number;
    fee: number;
    /** The key deposit a registration pays, in lovelace. */
    deposit?: number;
    /** The rewards a withdrawal brings in, in lovelace. */
    withdrawal?: number;
    txid?: string;
};

// A confirmed, self-addressed staking transaction as Blockfrost reports it, spending the account's
// first change address into its second: the backend classifies it by its certificate and
// withdrawal counts. Once the mocked history holds it, Suite upgrades the placeholder of the
// broadcast in place, as it does against a real backend once the transaction is indexed.
export const buildAdaStakingTx = ({
    kind,
    inputAmount,
    fee,
    deposit = 0,
    withdrawal = 0,
    txid = ADA_BROADCAST_TXID,
}: BuildAdaStakingTxParams) => {
    const [from, to] = addressJSON.change;
    if (from === undefined || to === undefined) {
        throw new Error('The ADA address fixture needs two change addresses');
    }
    const outputAmount = inputAmount - fee - deposit + withdrawal;
    const lovelace = (quantity: number) => [{ unit: 'lovelace', quantity: String(quantity) }];

    return {
        address: from.address,
        txHash: txid,
        txData: {
            hash: txid,
            block: 'c72853c702204bdab20016627b379fcbf4c5bc28564a3d6379be248aa1623754',
            block_height: ADA_BLOCK_HEIGHT,
            block_time: 1765880722,
            slot: 175000000,
            index: 1,
            output_amount: lovelace(outputAmount),
            fees: String(fee),
            deposit: String(deposit),
            size: 400,
            invalid_before: null,
            invalid_hereafter: null,
            utxo_count: 2,
            withdrawal_count: kind === 'withdrawal' ? 1 : 0,
            mir_cert_count: 0,
            delegation_count: kind === 'stake_registration' || kind === 'stake_delegation' ? 1 : 0,
            stake_cert_count: kind === 'stake_registration' ? 1 : 0,
            pool_update_count: 0,
            pool_retire_count: 0,
            asset_mint_or_burn_count: 0,
            redeemer_count: 0,
            valid_contract: true,
        },
        txUtxos: {
            hash: txid,
            inputs: [
                {
                    address: from.address,
                    amount: lovelace(inputAmount),
                    tx_hash: '48df2ef4a46c6df38818273d5d63b3b8251c3c3d032954763fdf1fa5f90a17a8',
                    output_index: 1,
                    collateral: false,
                    data_hash: null,
                },
            ],
            outputs: [
                {
                    address: to.address,
                    amount: lovelace(outputAmount),
                    output_index: 0,
                    data_hash: null,
                },
            ],
        },
    };
};

/** The account history once the mocked backend indexed one transaction. */
export const buildAdaHistory = (transaction: ReturnType<typeof buildAdaStakingTx>) => ({
    history: { total: 1, unconfirmed: 0, transactions: [transaction] },
    page: { index: 1, size: 8, total: 1 },
});

export const ADA_MOCKED_ACCOUNT = {
    descriptor: FIRST_ACCOUNT_DESCRIPTOR,
    empty: false,
    balance: '88858306',
    availableBalance: '88858306',
    tokens: [],
    history: { total: 0, unconfirmed: 0, transactions: [] },
    page: { index: 1, size: 8, total: 0 },
    misc: {
        staking: {
            address: 'stake1uytalm0k75njyj7v8z580ajs09v5v4lz6yp9akh8cgty43qunjqys',
            rewards: '0',
            isActive: false,
            poolId: null,
            drep: null,
        },
    },
    addresses: addressJSON,
};

export const ADA_MOCKED_EMPTY_ACCOUNT = {
    descriptor: 'some-other-descriptor',
    empty: true,
    balance: '0',
    availableBalance: '0',
    tokens: [],
    history: { total: 0, unconfirmed: 0, transactions: [] },
    page: { index: 1, size: 8, total: 0 },
    misc: {
        staking: {
            address: null,
            rewards: '0',
            isActive: false,
            poolId: null,
            drep: null,
        },
    },
    addresses: addressJSON,
};

export const fixtures = [
    {
        method: 'GET_SERVER_INFO',
        default: true,
        response: {
            type: 'message',
            data: {
                hostname: 'backend13',
                name: 'Cardano',
                shortcut: 'ada',
                testnet: false,
                version: '4.2.0',
                decimals: 6,
                blockHeight: 12822637,
                blockHash: 'd37a84e3f2a5a57e914b2ca0317b77a6521d308288ef85619e67fd771a60b3c1',
            },
        },
    },
    {
        method: 'GET_PROTOCOL_PARAMETERS',
        default: true,
        // The values Connect compiles in as its defaults, so the composed fees do not move.
        response: {
            type: 'message',
            data: {
                epoch: 600,
                min_fee_a: 44,
                min_fee_b: 155381,
                max_tx_size: 16384,
                max_val_size: '5000',
                key_deposit: '2000000',
                pool_deposit: '500000000',
                coins_per_utxo_size: '4310',
            },
        },
    },
    {
        method: 'GET_ACCOUNT_INFO',
        default: true,
        response: ({ params }: any) => ({
            data: isFirstAccount(params.descriptor) ? ADA_MOCKED_ACCOUNT : ADA_MOCKED_EMPTY_ACCOUNT,
        }),
    },
    {
        method: 'GET_ACCOUNT_UTXO',
        default: true,
        response: ({ params }: any) => {
            if (isFirstAccount(params.descriptor)) {
                return utxosJSON;
            }
        },
    },
    {
        method: 'ESTIMATE_FEE',
        default: true,
        response: { type: 'message', data: { lovelacePerByte: 44 } },
    },
    {
        method: 'SUBSCRIBE_ADDRESS',
        default: true,
        response: { type: 'message', data: { subscribed: true } },
    },
    {
        method: 'SUBSCRIBE_BLOCK',
        default: true,
        response: { type: 'message', data: { subscribed: true } },
    },
    {
        method: 'GET_BLOCK',
        default: true,
        response: {
            data: {
                time: 1506203091,
                height: null,
                hash: '5f20df933584822601f9e3f8c024eb5eb252fe8cefb24d1317dc3d432e940ebb',
                slot: null,
                epoch: null,
                epoch_slot: null,
                slot_leader: 'Genesis slot leader',
                size: 0,
                tx_count: 14505,
                output: '31112484745000000',
                fees: '0',
                block_vrf: null,
                previous_block: null,
                next_block: '89d9b5a5b8ddc8d7e5a6795e9774d97faf1efea59b2caf7eaf9f8c5b32059df4',
                confirmations: 5833137,
            },
        },
    },
    {
        method: 'PUSH_TRANSACTION',
        default: true,
        response: { type: 'message', data: ADA_BROADCAST_TXID },
    },
];
