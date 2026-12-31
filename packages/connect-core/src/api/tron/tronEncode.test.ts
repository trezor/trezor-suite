import { secp256k1 } from '@noble/curves/secp256k1.js';
import { bytesToHex, hexToBytes } from '@noble/hashes/utils.js';

import type { TronContracts } from '@trezor/connect-common';

import { encodeTronContractRawData } from './tronEncode';
import { decodeBroadcastTransaction, encodeBroadcastTransaction } from './tronProtobuf';
import { loadProtobufModules } from '../../data/protobufLoader';

const OWNER_ADDRESS = '41f2cd810c48c401d392ead3c6e1e1cb9f57750a58';
const TO_ADDRESS = '4141f82674a30ae1328745d08afe2d1a0a24195283';

const TRX_TRANSFER = {
    amount: '18123456',
    signature:
        'a7f8602b02413e9dded0170daa5b4ada9a2679198af276be456f4faea1bc326f5070789bec5e6471de3f726f4fe0c9daced8df183e4a62804db26d5650c59a521c',
    contract: {
        type: 'TransferContract',
        parameter: {
            value: {
                owner_address: OWNER_ADDRESS,
                to_address: TO_ADDRESS,
                amount: 18123456,
            },
        },
    },
    blockParams: {
        ref_block_bytes: 'e942',
        ref_block_hash: '6394747da9fee421',
        expiration: 1752562632000,
        timestamp: 1752562572000,
    },
} as const;

const FREEZE_CONTRACT: TronContracts = {
    type: 'FreezeBalanceV2Contract',
    parameter: {
        value: {
            owner_address: OWNER_ADDRESS,
            balance: 1000000,
            resource: 1,
        },
    },
};

const FREEZE = {
    signature:
        'a7f8602b02413e9dded0170daa5b4ada9a2679198af276be456f4faea1bc326f5070789bec5e6471de3f726f4fe0c9daced8df183e4a62804db26d5650c59a521c',
    blockParams: {
        ref_block_bytes: 'e942',
        ref_block_hash: '6394747da9fee421',
        expiration: 1752562632000,
        timestamp: 1752562572000,
    },
} as const;

const UNFREEZE_CONTRACT: TronContracts = {
    type: 'UnfreezeBalanceV2Contract',
    parameter: {
        value: {
            owner_address: OWNER_ADDRESS,
            balance: 1000000,
            resource: 1,
        },
    },
};

const UNFREEZE = {
    signature:
        'a7f8602b02413e9dded0170daa5b4ada9a2679198af276be456f4faea1bc326f5070789bec5e6471de3f726f4fe0c9daced8df183e4a62804db26d5650c59a521c',
    blockParams: {
        ref_block_bytes: 'e942',
        ref_block_hash: '6394747da9fee421',
        expiration: 1752562632000,
        timestamp: 1752562572000,
    },
} as const;

const WITHDRAW_CONTRACT: TronContracts = {
    type: 'WithdrawExpireUnfreezeContract',
    parameter: {
        value: {
            owner_address: OWNER_ADDRESS,
        },
    },
};

const WITHDRAW = {
    signature:
        'a7f8602b02413e9dded0170daa5b4ada9a2679198af276be456f4faea1bc326f5070789bec5e6471de3f726f4fe0c9daced8df183e4a62804db26d5650c59a521c',
    blockParams: {
        ref_block_bytes: 'e942',
        ref_block_hash: '6394747da9fee421',
        expiration: 1752562632000,
        timestamp: 1752562572000,
    },
} as const;

const CLAIM_CONTRACT: TronContracts = {
    type: 'WithdrawBalanceContract',
    parameter: {
        value: {
            owner_address: OWNER_ADDRESS,
        },
    },
};

const CLAIM = {
    signature:
        'a7f8602b02413e9dded0170daa5b4ada9a2679198af276be456f4faea1bc326f5070789bec5e6471de3f726f4fe0c9daced8df183e4a62804db26d5650c59a521c',
    blockParams: {
        ref_block_bytes: 'e942',
        ref_block_hash: '6394747da9fee421',
        expiration: 1752562632000,
        timestamp: 1752562572000,
    },
} as const;

const VOTE_CONTRACT: TronContracts = {
    type: 'VoteWitnessContract',
    parameter: {
        value: {
            owner_address: OWNER_ADDRESS,
            votes: [{ address: TO_ADDRESS, count: 5 }],
        },
    },
};

const VOTE = {
    signature:
        'a7f8602b02413e9dded0170daa5b4ada9a2679198af276be456f4faea1bc326f5070789bec5e6471de3f726f4fe0c9daced8df183e4a62804db26d5650c59a521c',
    blockParams: {
        ref_block_bytes: 'e942',
        ref_block_hash: '6394747da9fee421',
        expiration: 1752562632000,
        timestamp: 1752562572000,
    },
} as const;

const DELEGATE_CONTRACT: TronContracts = {
    type: 'DelegateResourceContract',
    parameter: {
        value: {
            owner_address: OWNER_ADDRESS,
            receiver_address: TO_ADDRESS,
            balance: 1000000,
            resource: 1,
            lock: true,
            lock_period: 86400,
        },
    },
};

const DELEGATE = {
    signature:
        'a7f8602b02413e9dded0170daa5b4ada9a2679198af276be456f4faea1bc326f5070789bec5e6471de3f726f4fe0c9daced8df183e4a62804db26d5650c59a521c',
    blockParams: {
        ref_block_bytes: 'e942',
        ref_block_hash: '6394747da9fee421',
        expiration: 1752562632000,
        timestamp: 1752562572000,
    },
} as const;

const UNDELEGATE_CONTRACT: TronContracts = {
    type: 'UnDelegateResourceContract',
    parameter: {
        value: {
            owner_address: OWNER_ADDRESS,
            receiver_address: TO_ADDRESS,
            balance: 1000000,
            resource: 1,
        },
    },
};

const UNDELEGATE = {
    signature:
        'a7f8602b02413e9dded0170daa5b4ada9a2679198af276be456f4faea1bc326f5070789bec5e6471de3f726f4fe0c9daced8df183e4a62804db26d5650c59a521c',
    blockParams: {
        ref_block_bytes: 'e942',
        ref_block_hash: '6394747da9fee421',
        expiration: 1752562632000,
        timestamp: 1752562572000,
    },
} as const;

beforeAll(async () => {
    await loadProtobufModules();
});

describe('tron/encodeBroadcastTransaction', () => {
    it('embeds rawData and signature for a TRX transfer', () => {
        const rawDataHex = bytesToHex(
            encodeTronContractRawData(TRX_TRANSFER.contract, TRX_TRANSFER.blockParams),
        );
        const result = encodeBroadcastTransaction(rawDataHex, TRX_TRANSFER.signature);

        const decoded = decodeBroadcastTransaction(result);
        expect(bytesToHex(decoded.rawData)).toBe(rawDataHex);
        expect(decoded.signature).toHaveLength(1);
        const { signature } = decoded;
        // @ts-expect-error: indexing with noUncheckedIndexedAccess
        const firstSignature: (typeof signature)[number] = signature[0];
        expect(bytesToHex(firstSignature)).toBe(TRX_TRANSFER.signature);
    });

    it('embeds rawData and signature for a freeze', () => {
        const rawDataHex = bytesToHex(
            encodeTronContractRawData(FREEZE_CONTRACT, FREEZE.blockParams),
        );
        const result = encodeBroadcastTransaction(rawDataHex, FREEZE.signature);

        const decoded = decodeBroadcastTransaction(result);
        expect(bytesToHex(decoded.rawData)).toBe(rawDataHex);
        expect(decoded.signature).toHaveLength(1);
        const { signature } = decoded;
        // @ts-expect-error: indexing with noUncheckedIndexedAccess
        const firstSignature: (typeof signature)[number] = signature[0];
        expect(bytesToHex(firstSignature)).toBe(FREEZE.signature);
    });

    it('embeds rawData and signature for an unfreeze', () => {
        const rawDataHex = bytesToHex(
            encodeTronContractRawData(UNFREEZE_CONTRACT, UNFREEZE.blockParams),
        );
        const result = encodeBroadcastTransaction(rawDataHex, UNFREEZE.signature);

        const decoded = decodeBroadcastTransaction(result);
        expect(bytesToHex(decoded.rawData)).toBe(rawDataHex);
        expect(decoded.signature).toHaveLength(1);
        const { signature } = decoded;
        // @ts-expect-error: indexing with noUncheckedIndexedAccess
        const firstSignature: (typeof signature)[number] = signature[0];
        expect(bytesToHex(firstSignature)).toBe(UNFREEZE.signature);
    });

    it('embeds rawData and signature for a withdraw', () => {
        const rawDataHex = bytesToHex(
            encodeTronContractRawData(WITHDRAW_CONTRACT, WITHDRAW.blockParams),
        );
        const result = encodeBroadcastTransaction(rawDataHex, WITHDRAW.signature);

        const decoded = decodeBroadcastTransaction(result);
        expect(bytesToHex(decoded.rawData)).toBe(rawDataHex);
        expect(decoded.signature).toHaveLength(1);
        const { signature } = decoded;
        // @ts-expect-error: indexing with noUncheckedIndexedAccess
        const firstSignature: (typeof signature)[number] = signature[0];
        expect(bytesToHex(firstSignature)).toBe(WITHDRAW.signature);
    });

    it('embeds rawData and signature for a claim', () => {
        const rawDataHex = bytesToHex(encodeTronContractRawData(CLAIM_CONTRACT, CLAIM.blockParams));
        const result = encodeBroadcastTransaction(rawDataHex, CLAIM.signature);

        const decoded = decodeBroadcastTransaction(result);
        expect(bytesToHex(decoded.rawData)).toBe(rawDataHex);
        expect(decoded.signature).toHaveLength(1);
        const { signature } = decoded;
        // @ts-expect-error: indexing with noUncheckedIndexedAccess
        const firstSignature: (typeof signature)[number] = signature[0];
        expect(bytesToHex(firstSignature)).toBe(CLAIM.signature);
    });

    it('embeds rawData and signature for a vote', () => {
        const rawDataHex = bytesToHex(encodeTronContractRawData(VOTE_CONTRACT, VOTE.blockParams));
        const result = encodeBroadcastTransaction(rawDataHex, VOTE.signature);

        const decoded = decodeBroadcastTransaction(result);
        expect(bytesToHex(decoded.rawData)).toBe(rawDataHex);
        expect(decoded.signature).toHaveLength(1);
        const { signature } = decoded;
        // @ts-expect-error: indexing with noUncheckedIndexedAccess
        const firstSignature: (typeof signature)[number] = signature[0];
        expect(bytesToHex(firstSignature)).toBe(VOTE.signature);
    });

    it('embeds rawData and signature for a delegate', () => {
        const rawDataHex = bytesToHex(
            encodeTronContractRawData(DELEGATE_CONTRACT, DELEGATE.blockParams),
        );
        const result = encodeBroadcastTransaction(rawDataHex, DELEGATE.signature);

        const decoded = decodeBroadcastTransaction(result);
        expect(bytesToHex(decoded.rawData)).toBe(rawDataHex);
        expect(decoded.signature).toHaveLength(1);
        const { signature } = decoded;
        // @ts-expect-error: indexing with noUncheckedIndexedAccess
        const firstSignature: (typeof signature)[number] = signature[0];
        expect(bytesToHex(firstSignature)).toBe(DELEGATE.signature);
    });

    it('embeds rawData and signature for an undelegate', () => {
        const rawDataHex = bytesToHex(
            encodeTronContractRawData(UNDELEGATE_CONTRACT, UNDELEGATE.blockParams),
        );
        const result = encodeBroadcastTransaction(rawDataHex, UNDELEGATE.signature);

        const decoded = decodeBroadcastTransaction(result);
        expect(bytesToHex(decoded.rawData)).toBe(rawDataHex);
        expect(decoded.signature).toHaveLength(1);
        const { signature } = decoded;
        // @ts-expect-error: indexing with noUncheckedIndexedAccess
        const firstSignature: (typeof signature)[number] = signature[0];
        expect(bytesToHex(firstSignature)).toBe(UNDELEGATE.signature);
    });
});

describe('tron/encodeTronContractRawData', () => {
    // Contract call signed by the firmware, see its common/tests/fixtures/tron/sign_tx.json.
    const contract_address = '4142a1e39aefa49290f2b3f9ed688d7cecf86cd6e0';
    const data =
        'a9059cbb000000000000000000000000f59b1e8c74ed1a925eef999c9f6f2dac11c11a9f00000000000000000000000000000000000000000000000000000000000f4240';
    const blockParams = {
        ref_block_bytes: '910e',
        ref_block_hash: 'a65791b6ace7540b',
        expiration: 1787647044000,
        timestamp: 1787645784622,
        fee_limit: 100000000,
    };
    const encodeCall = (call_value: number) => {
        const value = { owner_address: OWNER_ADDRESS, contract_address, call_value, data };

        return encodeTronContractRawData(
            { type: 'TriggerSmartContract', parameter: { value } },
            blockParams,
        );
    };

    it('returns the bytes the firmware signed for a call with call_value', () => {
        const publicKey = hexToBytes(
            '02aee772c640a56bfd434cc6c41b661467f0fac8ad922cd0d6f37a25a9faab506c',
        );
        const signature = hexToBytes(
            'd805b9a608c361bb8a86e3b2037b9f5674281c0443c42e54293fc51d0bfc2a564bd60788f68f99512a4de3f514f8ef6d2c3548056253ae4992d8c95b1e3824ca',
        );

        expect(secp256k1.verify(signature, encodeCall(1234567), publicKey)).toBe(true);
    });

    it('includes a call_value of 0, as the firmware signs it', () => {
        expect(bytesToHex(encodeCall(0))).toContain(`${contract_address}1800`);
    });
});
