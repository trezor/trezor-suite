import { create, toBinary } from '@bufbuild/protobuf';
import { hexToBytes } from '@noble/hashes/utils.js';

import type { TronContracts } from '@trezor/connect-common';
import { protobufManager } from '@trezor/protobuf';
import { TronRawContractType } from '@trezor/protobuf/src/definitions/messages-tron';

type BlockParams = {
    ref_block_bytes: string;
    ref_block_hash: string;
    expiration: number;
    timestamp: number;
    fee_limit?: number;
    data?: string;
};

const contractTypeUrl = (name: string) => `type.googleapis.com/protocol.${name}`;

const encodeMessage = (name: string, fields: Record<string, unknown>) => {
    const { schema } = protobufManager.findSchema(name);

    return toBinary(schema, create(schema, fields));
};

const encodeInnerContract = (contract: TronContracts) => {
    switch (contract.type) {
        case 'TransferContract': {
            const { owner_address, to_address, amount } = contract.parameter.value;

            return encodeMessage('TronTransferContract', {
                ownerAddress: hexToBytes(owner_address ?? ''),
                toAddress: hexToBytes(to_address ?? ''),
                amount: BigInt(amount ?? 0),
            });
        }
        case 'TriggerSmartContract': {
            const { owner_address, contract_address, call_value, data } = contract.parameter.value;

            return encodeMessage('TronTriggerSmartContract', {
                ownerAddress: hexToBytes(owner_address ?? ''),
                contractAddress: hexToBytes(contract_address ?? ''),
                // The firmware signs an explicit 0 too, so only a missing value is omitted.
                callValue: call_value == null ? undefined : BigInt(call_value),
                data: hexToBytes(data ?? ''),
            });
        }
        case 'FreezeBalanceV2Contract': {
            const { owner_address, balance, resource } = contract.parameter.value;

            return encodeMessage('TronFreezeBalanceV2Contract', {
                ownerAddress: hexToBytes(owner_address ?? ''),
                balance: BigInt(balance ?? 0),
                // The default BANDWIDTH (0) is omitted to match the firmware signature.
                resource: resource || undefined,
            });
        }
        case 'UnfreezeBalanceV2Contract': {
            const { owner_address, balance, resource } = contract.parameter.value;

            return encodeMessage('TronUnfreezeBalanceV2Contract', {
                ownerAddress: hexToBytes(owner_address ?? ''),
                balance: BigInt(balance ?? 0),
                // The default BANDWIDTH (0) is omitted to match the firmware signature.
                resource: resource || undefined,
            });
        }
        case 'WithdrawExpireUnfreezeContract': {
            const { owner_address } = contract.parameter.value;

            return encodeMessage('TronWithdrawUnfreeze', {
                ownerAddress: hexToBytes(owner_address ?? ''),
            });
        }
        case 'WithdrawBalanceContract': {
            const { owner_address } = contract.parameter.value;

            return encodeMessage('TronWithdrawBalance', {
                ownerAddress: hexToBytes(owner_address ?? ''),
            });
        }
        case 'VoteWitnessContract': {
            const { owner_address, votes } = contract.parameter.value;

            return encodeMessage('TronVoteWitnessContract', {
                ownerAddress: hexToBytes(owner_address ?? ''),
                votes: (votes ?? []).map(({ address, count }) => ({
                    address: hexToBytes(address ?? ''),
                    count: BigInt(count ?? 0),
                })),
            });
        }
        case 'DelegateResourceContract': {
            const { owner_address, receiver_address, balance, resource, lock, lock_period } =
                contract.parameter.value;

            return encodeMessage('TronDelegateResourceContract', {
                ownerAddress: hexToBytes(owner_address ?? ''),
                receiverAddress: hexToBytes(receiver_address ?? ''),
                balance: BigInt(balance ?? 0),
                // The default BANDWIDTH (0) is omitted to match the firmware signature.
                resource: resource || undefined,
                // The default false/0 are omitted to match the firmware signature.
                lock: lock || undefined,
                lockPeriod: lock_period ? BigInt(lock_period) : undefined,
            });
        }
        case 'UnDelegateResourceContract': {
            const { owner_address, receiver_address, balance, resource } = contract.parameter.value;

            return encodeMessage('TronUnDelegateResourceContract', {
                ownerAddress: hexToBytes(owner_address ?? ''),
                receiverAddress: hexToBytes(receiver_address ?? ''),
                balance: BigInt(balance ?? 0),
                // The default BANDWIDTH (0) is omitted to match the firmware signature.
                resource: resource || undefined,
            });
        }
        default:
            throw new Error(
                `Unsupported contract type for encoding: ${(contract as { type: string }).type}`,
            );
    }
};

export const encodeTronContractRawData = (
    contract: TronContracts,
    blockParams: BlockParams,
): Uint8Array => {
    const value = encodeInnerContract(contract);
    const { ref_block_bytes, ref_block_hash, expiration, timestamp, fee_limit, data } = blockParams;

    return encodeMessage('TronRawTransaction', {
        refBlockBytes: hexToBytes(ref_block_bytes),
        refBlockHash: hexToBytes(ref_block_hash),
        expiration: BigInt(expiration),
        timestamp: BigInt(timestamp),
        // fee_limit is only valid for smart-contract calls; TRON ignores it on transfers.
        feeLimit: contract.type === 'TriggerSmartContract' ? BigInt(fee_limit ?? 0) : undefined,
        data: data ? hexToBytes(data) : undefined,
        contract: [
            {
                type: TronRawContractType[contract.type],
                parameter: {
                    typeUrl: contractTypeUrl(contract.type),
                    value,
                },
            },
        ],
    });
};
