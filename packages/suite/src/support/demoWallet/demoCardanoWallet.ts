import { type BlockfrostTransaction } from '@trezor/blockchain-link-types';
import { transformTransaction } from '@trezor/blockchain-link-utils/src/blockfrost';
import { type AccountInfo } from '@trezor/connect';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { type DemoWalletAccount, createDemoWalletAccount } from './createDemoWalletAccount';
import {
    DEMO_CARDANO_STAKE_ADDRESS,
    DEMO_CARDANO_XPUB,
    DEMO_COUNTERPARTIES,
    getDemoCardanoAddress,
} from './demoWalletAddresses';
import {
    createDemoHash,
    getDemoBlockHeight,
    getDemoCardanoSlot,
    getDemoTimestamp,
} from './demoWalletFixtureUtils';

const CARDANO = asNetworkSymbol('ada');

const LOVELACE_PER_ADA = 1_000_000;
// The deposit a stake key registration locks until the key is deregistered.
const STAKE_KEY_DEPOSIT = 2 * LOVELACE_PER_ADA;

const RECEIVED = 1_260 * LOVELACE_PER_ADA;
const AFTER_REGISTRATION = RECEIVED - STAKE_KEY_DEPOSIT - 174_433;
const AFTER_VOTE_DELEGATION = AFTER_REGISTRATION - 172_761;
const SENT = 7.5 * LOVELACE_PER_ADA;
const BALANCE = AFTER_VOTE_DELEGATION - SENT - 168_801;

const receiveAddress = (index: number) => getDemoCardanoAddress({ chain: 'receive', index });
const changeAddress = (index: number) => getDemoCardanoAddress({ chain: 'change', index });

const getLovelaceAmount = (lovelace: number) => [
    { unit: 'lovelace', quantity: lovelace.toString(), decimals: 6, ticker: null, name: null },
];

type DemoCardanoInput = {
    address: string;
    lovelace: number;
    /** The transaction and output this input spends. */
    spends: { seed: string; outputIndex: number };
};

type DemoCardanoOutput = {
    address: string;
    lovelace: number;
};

type CreateCardanoTransactionParams = {
    seed: string;
    timestamp: number;
    /** The address of the account Blockfrost lists the transaction under. */
    address: string;
    inputs: DemoCardanoInput[];
    outputs: DemoCardanoOutput[];
    depositLovelace?: number;
    stakeCertificateCount?: number;
    delegationCount?: number;
};

const sumLovelace = (items: readonly { lovelace: number }[]) =>
    items.reduce((sum, { lovelace }) => sum + lovelace, 0);

const createCardanoTransaction = ({
    seed,
    timestamp,
    address,
    inputs,
    outputs,
    depositLovelace = 0,
    stakeCertificateCount = 0,
    delegationCount = 0,
}: CreateCardanoTransactionParams): BlockfrostTransaction => {
    const hash = createDemoHash(seed);
    const blockHeight = getDemoBlockHeight('ada', timestamp);
    const slot = getDemoCardanoSlot(timestamp);

    return {
        address,
        txHash: hash,
        txUtxos: {
            hash,
            inputs: inputs.map(input => ({
                address: input.address,
                amount: getLovelaceAmount(input.lovelace),
                tx_hash: createDemoHash(input.spends.seed),
                output_index: input.spends.outputIndex,
                data_hash: null,
                collateral: false,
            })),
            outputs: outputs.map((output, outputIndex) => ({
                address: output.address,
                amount: getLovelaceAmount(output.lovelace),
                output_index: outputIndex,
                data_hash: null,
            })),
        },
        txData: {
            hash,
            block: createDemoHash(`ada-block-${blockHeight}`),
            block_height: blockHeight,
            block_time: timestamp,
            slot,
            index: 3,
            output_amount: getLovelaceAmount(sumLovelace(outputs)),
            // What the inputs hold beyond the outputs is the fee, less a deposit that was locked.
            fees: (sumLovelace(inputs) - sumLovelace(outputs) - depositLovelace).toString(),
            deposit: depositLovelace.toString(),
            size: 300 + 64 * (inputs.length + outputs.length),
            invalid_before: null,
            invalid_hereafter: (slot + 7_200).toString(),
            utxo_count: inputs.length + outputs.length,
            withdrawal_count: 0,
            mir_cert_count: 0,
            delegation_count: delegationCount,
            stake_cert_count: stakeCertificateCount,
            pool_update_count: 0,
            pool_retire_count: 0,
            asset_mint_or_burn_count: 0,
            redeemer_count: 0,
            valid_contract: true,
        },
    };
};

const CARDANO_TRANSACTIONS: BlockfrostTransaction[] = [
    createCardanoTransaction({
        seed: 'ada-received-1',
        timestamp: getDemoTimestamp({ day: 2, hour: 7, minute: 30 }),
        address: receiveAddress(0),
        inputs: [
            {
                address: DEMO_COUNTERPARTIES.cardanoOther,
                lovelace: RECEIVED + 25 * LOVELACE_PER_ADA + 168_405,
                spends: { seed: 'ada-received-1-funding', outputIndex: 0 },
            },
        ],
        outputs: [
            { address: receiveAddress(0), lovelace: RECEIVED },
            { address: DEMO_COUNTERPARTIES.cardanoOther, lovelace: 25 * LOVELACE_PER_ADA },
        ],
    }),
    // F26: registers the stake key and delegates it to a pool in one transaction. The delegated
    // balance stays where it is; only the fee and the key deposit leave.
    createCardanoTransaction({
        seed: 'F26',
        timestamp: getDemoTimestamp({ day: 8, hour: 10, minute: 15 }),
        address: receiveAddress(0),
        inputs: [
            {
                address: receiveAddress(0),
                lovelace: RECEIVED,
                spends: { seed: 'ada-received-1', outputIndex: 0 },
            },
        ],
        outputs: [{ address: changeAddress(0), lovelace: AFTER_REGISTRATION }],
        depositLovelace: STAKE_KEY_DEPOSIT,
        stakeCertificateCount: 1,
        delegationCount: 1,
    }),
    // F19: Blockfrost does not report the vote delegation certificate, so the transaction only
    // shows as the account paying a fee to itself.
    createCardanoTransaction({
        seed: 'F19',
        timestamp: getDemoTimestamp({ day: 12, hour: 13, minute: 50 }),
        address: changeAddress(0),
        inputs: [
            {
                address: changeAddress(0),
                lovelace: AFTER_REGISTRATION,
                spends: { seed: 'F26', outputIndex: 0 },
            },
        ],
        outputs: [{ address: changeAddress(1), lovelace: AFTER_VOTE_DELEGATION }],
    }),
    createCardanoTransaction({
        seed: 'ada-sent-1',
        timestamp: getDemoTimestamp({ day: 21, hour: 15, minute: 5 }),
        address: changeAddress(1),
        inputs: [
            {
                address: changeAddress(1),
                lovelace: AFTER_VOTE_DELEGATION,
                spends: { seed: 'F19', outputIndex: 0 },
            },
        ],
        outputs: [
            { address: DEMO_COUNTERPARTIES.cardanoOther, lovelace: SENT },
            { address: changeAddress(2), lovelace: BALANCE },
        ],
    }),
];

type GetCardanoAddressParams = {
    address: string;
    /** Blockfrost leaves the account index of a path to the client. */
    path: string;
    received?: number;
    sent?: number;
    transfers?: number;
};

const getCardanoAddress = ({
    address,
    path,
    received = 0,
    sent = 0,
    transfers = 0,
}: GetCardanoAddressParams) => ({
    address,
    path,
    transfers,
    balance: (received - sent).toString(),
    sent: sent.toString(),
    received: received.toString(),
});

export const createDemoCardanoAccounts = (): DemoWalletAccount[] => {
    const addresses = {
        used: [
            getCardanoAddress({
                address: receiveAddress(0),
                path: "m/1852'/1815'/i'/0/0",
                received: RECEIVED,
                sent: RECEIVED,
                transfers: 2,
            }),
        ],
        unused: [getCardanoAddress({ address: receiveAddress(1), path: "m/1852'/1815'/i'/0/1" })],
        change: [
            getCardanoAddress({
                address: changeAddress(0),
                path: "m/1852'/1815'/i'/1/0",
                received: AFTER_REGISTRATION,
                sent: AFTER_REGISTRATION,
                transfers: 2,
            }),
            getCardanoAddress({
                address: changeAddress(1),
                path: "m/1852'/1815'/i'/1/1",
                received: AFTER_VOTE_DELEGATION,
                sent: AFTER_VOTE_DELEGATION,
                transfers: 2,
            }),
            getCardanoAddress({
                address: changeAddress(2),
                path: "m/1852'/1815'/i'/1/2",
                received: BALANCE,
                transfers: 1,
            }),
            getCardanoAddress({ address: changeAddress(3), path: "m/1852'/1815'/i'/1/3" }),
        ],
    };

    const accountInfo: AccountInfo = {
        descriptor: DEMO_CARDANO_XPUB,
        balance: BALANCE.toString(),
        availableBalance: BALANCE.toString(),
        empty: false,
        addresses,
        history: {
            total: CARDANO_TRANSACTIONS.length,
            unconfirmed: 0,
            transactions: CARDANO_TRANSACTIONS.map(transaction =>
                transformTransaction(transaction, addresses),
            ),
        },
        misc: {
            staking: {
                address: DEMO_CARDANO_STAKE_ADDRESS,
                isActive: true,
                rewards: '0',
                poolId: 'pool1demo0wallet0cardano0stake0pool'.padEnd(56, '0'),
                drep: {
                    drep_id: 'drep_always_abstain',
                    hex: '',
                    amount: BALANCE.toString(),
                    active: true,
                    active_epoch: null,
                    has_script: false,
                },
            },
        },
        page: { index: 1, size: 25, total: 1 },
    };

    return [
        createDemoWalletAccount({
            symbol: CARDANO,
            index: 0,
            path: "m/1852'/1815'/0'",
            accountType: 'normal',
            accountInfo,
        }),
    ];
};
