import type { EthereumStakingScenario } from './mockStakingAccounts';
import { AddressDisplayOptions } from '../src/settings';
import type { FeeInfo } from '../src/transaction';

/**
 * The oracle of the Ethereum staking write side: every device and backend call the legacy desktop
 * actions and mobile thunks make for a stake, an unstake and a withdrawal, recorded once from them
 * on the Ethereum staking scenario accounts below. The legacy recording tests keep asserting their calls equal
 * these, and the EVM kit's golden test asserts the same calls with the known differences named.
 */
export type EthereumStakingGoldenOperation = 'stake' | 'unstake' | 'withdraw';

export type EthereumStakingGoldenPlatform = 'desktop' | 'mobile';

export type EthereumStakingGoldenCall = {
    method: 'estimateFee' | 'getAccountInfo' | 'ethereumSignTransaction' | 'pushTransaction';
    params: unknown;
};

// The desktop push is not recorded: its thunk is private to the review modal's decision and
// sends the same four fields as the mobile push, which stakeActions.ts shows.
export type EthereumStakingGoldenRecording = {
    compose: readonly EthereumStakingGoldenCall[];
    sign: readonly EthereumStakingGoldenCall[];
    push: readonly EthereumStakingGoldenCall[];
};

export const MOCK_ETHEREUM_STAKING_GOLDEN_SCENARIOS: Record<
    EthereumStakingGoldenOperation,
    EthereumStakingScenario
> = {
    stake: 'active',
    unstake: 'active',
    withdraw: 'claimable',
};

// In wei: a stake of 1 ETH on the 1.5 ETH balance, an unstake of 0.5 ETH of the 2.05 ETH
// staked, the withdrawal of the 0.5 ETH claimable amount.
export const MOCK_ETHEREUM_STAKING_GOLDEN_AMOUNTS: Record<EthereumStakingGoldenOperation, string> =
    {
        stake: '1000000000000000000',
        unstake: '500000000000000000',
        withdraw: '500000000000000000',
    };

export const MOCK_ETHEREUM_STAKING_GOLDEN_FEE_INFO: FeeInfo = {
    blockHeight: 21_000_000,
    blockTime: 12,
    minFee: 1,
    maxFee: 100,
    minPriorityFee: 1,
    levels: [
        {
            label: 'low',
            feePerUnit: '10',
            feeLimit: '21000',
            maxFeePerGas: '10',
            maxPriorityFeePerGas: '1',
            blocks: 6,
        },
        {
            label: 'normal',
            feePerUnit: '20',
            feeLimit: '21000',
            maxFeePerGas: '20',
            maxPriorityFeePerGas: '1',
            blocks: 3,
        },
        {
            label: 'high',
            feePerUnit: '30',
            feeLimit: '21000',
            maxFeePerGas: '30',
            maxPriorityFeePerGas: '2',
            blocks: 1,
        },
    ],
};

// What the mocked backend and device answer, the same on every platform and in the kit. The
// signed bytes are a complete EIP-1559 transaction, the Connect fixture 'EIP-1559 tx - ETH
// contract call' of connect-core's ethereumSignTx, so they decode and hash to the txid it names.
export const MOCK_ETHEREUM_STAKING_GOLDEN_RESPONSES = {
    estimatedGasLimit: '300000',
    confirmedNonce: '7',
    serializedTx:
        '0x02f874818913850b2d215740850b2d2318f8825e5694958c6abb69fef37cb1e8f1babb745da3bec78f86872386f26fc1000080c080a03e6f0a17f515ccfdfdd5d6320dcc006959e942b715e78a52decb5d93ffb97af5a02f45463634e03d918ac099db760b2ca47f9f1ba900d86bf670a21cb46c41ddbe',
    txid: '0xstakingtxid',
    // The txid a node gives the signed bytes, their keccak-256 hash.
    signedTxid: '0xdbfebc05b18c0b5a1e28e8f93283409c6c58fa0cd09610d2f0c580751d535de0',
} as const;

// The wallet settings the signing and the push read: chunkified addresses on the device, the
// alternative RPC allowed.
export const MOCK_ETHEREUM_STAKING_GOLDEN_SETTINGS = {
    addressDisplayType: AddressDisplayOptions.CHUNKED,
    mevProtection: true,
} as const;

export const MOCK_ETHEREUM_STAKING_GOLDEN_DEVICE = {
    path: 'device-id:1',
    instance: 1,
    state: { sessionId: '1', staticSessionId: '1stTestnetAddress@device_id:0' },
    useEmptyPassphrase: true,
} as const;

/** Collects the calls of the mocked device and backend in the order they were made. */
export const createEthereumStakingGoldenRecorder = () => {
    const calls: EthereumStakingGoldenCall[] = [];

    const record =
        <TResponse>(method: EthereumStakingGoldenCall['method'], response: TResponse) =>
        (params: unknown): Promise<TResponse> => {
            calls.push({ method, params });

            return Promise.resolve(response);
        };

    const take = (): readonly EthereumStakingGoldenCall[] => calls.splice(0);

    return { record, take };
};

export const mockEthereumStakingGoldenPayloads: Record<
    EthereumStakingGoldenPlatform,
    Record<EthereumStakingGoldenOperation, EthereumStakingGoldenRecording>
> = {
    desktop: {
        stake: {
            compose: [
                {
                    method: 'estimateFee',
                    params: {
                        coin: 'eth',
                        identity: '1stTestnetAddress@device_id:0',
                        request: {
                            blocks: [2],
                            specific: {
                                from: 'eth_active',
                                to: '0xD523794C879D9eC028960a231F866758e405bE34',
                                value: '0xde0b6b3a7640000',
                                data: '0x3a29dbae0000000000000000000000000000000000000000000000000000000000000001',
                            },
                        },
                    },
                },
            ],
            sign: [
                {
                    method: 'getAccountInfo',
                    params: {
                        coin: 'eth',
                        descriptor: 'eth_active',
                        identity: '1stTestnetAddress@device_id:0',
                        details: 'basic',
                        confirmedNonce: true,
                    },
                },
                {
                    method: 'estimateFee',
                    params: {
                        coin: 'eth',
                        identity: '1stTestnetAddress@device_id:0',
                        request: {
                            blocks: [2],
                            specific: {
                                from: 'eth_active',
                                to: '0xD523794C879D9eC028960a231F866758e405bE34',
                                value: '0xde0b6b3a7640000',
                                data: '0x3a29dbae0000000000000000000000000000000000000000000000000000000000000001',
                            },
                        },
                    },
                },
                {
                    method: 'ethereumSignTransaction',
                    params: {
                        device: {
                            path: 'device-id:1',
                            instance: 1,
                            state: {
                                sessionId: '1',
                                staticSessionId: '1stTestnetAddress@device_id:0',
                            },
                            useEmptyPassphrase: true,
                        },
                        path: "m/44'/60'/0'/0/1",
                        transaction: {
                            to: '0xD523794C879D9eC028960a231F866758e405bE34',
                            value: '0xde0b6b3a7640000',
                            chainId: 1,
                            nonce: '0x7',
                            gasLimit: '0x7ef40',
                            data: '0x3a29dbae0000000000000000000000000000000000000000000000000000000000000001',
                            maxFeePerGas: '0x4a817c800',
                            maxPriorityFeePerGas: '0x3b9aca00',
                        },
                        chunkify: true,
                    },
                },
            ],
            push: [],
        },
        unstake: {
            compose: [
                {
                    method: 'getAccountInfo',
                    params: {
                        coin: 'eth',
                        identity: '1stTestnetAddress@device_id:0',
                        details: 'tokenBalances',
                        descriptor: 'eth_active',
                    },
                },
                {
                    method: 'estimateFee',
                    params: {
                        coin: 'eth',
                        identity: '1stTestnetAddress@device_id:0',
                        request: {
                            blocks: [2],
                            specific: {
                                from: 'eth_active',
                                to: '0xD523794C879D9eC028960a231F866758e405bE34',
                                value: '0x0',
                                data: '0x76ec871c00000000000000000000000000000000000000000000000006f05b59d3b2000000000000000000000000000000000000000000000000000000000000000000050000000000000000000000000000000000000000000000000000000000000001',
                            },
                        },
                    },
                },
            ],
            sign: [
                {
                    method: 'getAccountInfo',
                    params: {
                        coin: 'eth',
                        descriptor: 'eth_active',
                        identity: '1stTestnetAddress@device_id:0',
                        details: 'basic',
                        confirmedNonce: true,
                    },
                },
                {
                    method: 'getAccountInfo',
                    params: {
                        coin: 'eth',
                        identity: '1stTestnetAddress@device_id:0',
                        details: 'tokenBalances',
                        descriptor: 'eth_active',
                    },
                },
                {
                    method: 'estimateFee',
                    params: {
                        coin: 'eth',
                        identity: '1stTestnetAddress@device_id:0',
                        request: {
                            blocks: [2],
                            specific: {
                                from: 'eth_active',
                                to: '0xD523794C879D9eC028960a231F866758e405bE34',
                                value: '0x0',
                                data: '0x76ec871c00000000000000000000000000000000000000000000000006f05b59d3b2000000000000000000000000000000000000000000000000000000000000000000050000000000000000000000000000000000000000000000000000000000000001',
                            },
                        },
                    },
                },
                {
                    method: 'ethereumSignTransaction',
                    params: {
                        device: {
                            path: 'device-id:1',
                            instance: 1,
                            state: {
                                sessionId: '1',
                                staticSessionId: '1stTestnetAddress@device_id:0',
                            },
                            useEmptyPassphrase: true,
                        },
                        path: "m/44'/60'/0'/0/1",
                        transaction: {
                            to: '0xD523794C879D9eC028960a231F866758e405bE34',
                            value: '0x0',
                            chainId: 1,
                            nonce: '0x7',
                            gasLimit: '0x7ef40',
                            data: '0x76ec871c00000000000000000000000000000000000000000000000006f05b59d3b2000000000000000000000000000000000000000000000000000000000000000000050000000000000000000000000000000000000000000000000000000000000001',
                            maxFeePerGas: '0x4a817c800',
                            maxPriorityFeePerGas: '0x3b9aca00',
                        },
                        chunkify: true,
                    },
                },
            ],
            push: [],
        },
        withdraw: {
            compose: [
                {
                    method: 'getAccountInfo',
                    params: {
                        coin: 'eth',
                        identity: '1stTestnetAddress@device_id:0',
                        details: 'tokenBalances',
                        descriptor: 'eth_claimable',
                    },
                },
                {
                    method: 'estimateFee',
                    params: {
                        coin: 'eth',
                        identity: '1stTestnetAddress@device_id:0',
                        request: {
                            blocks: [2],
                            specific: {
                                from: 'eth_claimable',
                                to: '0x7a7f0b3c23C23a31cFcb0c44709be70d4D545c6e',
                                value: '0x0',
                                data: '0x33986ffa',
                            },
                        },
                    },
                },
            ],
            sign: [
                {
                    method: 'getAccountInfo',
                    params: {
                        coin: 'eth',
                        descriptor: 'eth_claimable',
                        identity: '1stTestnetAddress@device_id:0',
                        details: 'basic',
                        confirmedNonce: true,
                    },
                },
                {
                    method: 'getAccountInfo',
                    params: {
                        coin: 'eth',
                        identity: '1stTestnetAddress@device_id:0',
                        details: 'tokenBalances',
                        descriptor: 'eth_claimable',
                    },
                },
                {
                    method: 'estimateFee',
                    params: {
                        coin: 'eth',
                        identity: '1stTestnetAddress@device_id:0',
                        request: {
                            blocks: [2],
                            specific: {
                                from: 'eth_claimable',
                                to: '0x7a7f0b3c23C23a31cFcb0c44709be70d4D545c6e',
                                value: '0x0',
                                data: '0x33986ffa',
                            },
                        },
                    },
                },
                {
                    method: 'ethereumSignTransaction',
                    params: {
                        device: {
                            path: 'device-id:1',
                            instance: 1,
                            state: {
                                sessionId: '1',
                                staticSessionId: '1stTestnetAddress@device_id:0',
                            },
                            useEmptyPassphrase: true,
                        },
                        path: "m/44'/60'/0'/0/1",
                        transaction: {
                            to: '0x7a7f0b3c23C23a31cFcb0c44709be70d4D545c6e',
                            value: '0x0',
                            chainId: 1,
                            nonce: '0x7',
                            gasLimit: '0x7ef40',
                            data: '0x33986ffa',
                            maxFeePerGas: '0x4a817c800',
                            maxPriorityFeePerGas: '0x3b9aca00',
                        },
                        chunkify: true,
                    },
                },
            ],
            push: [],
        },
    },
    mobile: {
        stake: {
            compose: [
                {
                    method: 'estimateFee',
                    params: {
                        coin: 'eth',
                        identity: '1stTestnetAddress@device_id:0',
                        request: {
                            blocks: [2],
                            specific: {
                                from: 'eth_active',
                                to: '0xD523794C879D9eC028960a231F866758e405bE34',
                                value: '0xde0b6b3a7640000',
                                data: '0x3a29dbae000000000000000000000000000000000000000000000000000000000000006f',
                            },
                        },
                    },
                },
            ],
            sign: [
                {
                    method: 'getAccountInfo',
                    params: {
                        coin: 'eth',
                        descriptor: 'eth_active',
                        identity: '1stTestnetAddress@device_id:0',
                        details: 'basic',
                        confirmedNonce: true,
                    },
                },
                {
                    method: 'ethereumSignTransaction',
                    params: {
                        device: {
                            path: 'device-id:1',
                            instance: 1,
                            state: {
                                sessionId: '1',
                                staticSessionId: '1stTestnetAddress@device_id:0',
                            },
                            useEmptyPassphrase: true,
                        },
                        path: "m/44'/60'/0'/0/1",
                        transaction: {
                            to: '0xD523794C879D9eC028960a231F866758e405bE34',
                            value: '0xde0b6b3a7640000',
                            chainId: 1,
                            nonce: '0x7',
                            gasLimit: '0x7ef40',
                            data: '0x3a29dbae000000000000000000000000000000000000000000000000000000000000006f',
                            maxFeePerGas: '0x4a817c800',
                            maxPriorityFeePerGas: '0x3b9aca00',
                        },
                    },
                },
            ],
            push: [
                {
                    method: 'pushTransaction',
                    params: {
                        tx: '0x02f874818913850b2d215740850b2d2318f8825e5694958c6abb69fef37cb1e8f1babb745da3bec78f86872386f26fc1000080c080a03e6f0a17f515ccfdfdd5d6320dcc006959e942b715e78a52decb5d93ffb97af5a02f45463634e03d918ac099db760b2ca47f9f1ba900d86bf670a21cb46c41ddbe',
                        coin: 'eth',
                        identity: '1stTestnetAddress@device_id:0',
                        disableAlternativeRPC: false,
                    },
                },
            ],
        },
        unstake: {
            compose: [
                {
                    method: 'estimateFee',
                    params: {
                        coin: 'eth',
                        identity: '1stTestnetAddress@device_id:0',
                        request: {
                            blocks: [2],
                            specific: {
                                from: 'eth_active',
                                to: '0xD523794C879D9eC028960a231F866758e405bE34',
                                value: '0x0',
                                data: '0x76ec871c00000000000000000000000000000000000000000000000006f05b59d3b200000000000000000000000000000000000000000000000000000000000000000005000000000000000000000000000000000000000000000000000000000000006f',
                            },
                        },
                    },
                },
            ],
            sign: [
                {
                    method: 'getAccountInfo',
                    params: {
                        coin: 'eth',
                        identity: '1stTestnetAddress@device_id:0',
                        details: 'tokenBalances',
                        descriptor: 'eth_active',
                    },
                },
                {
                    method: 'getAccountInfo',
                    params: {
                        coin: 'eth',
                        descriptor: 'eth_active',
                        identity: '1stTestnetAddress@device_id:0',
                        details: 'basic',
                        confirmedNonce: true,
                    },
                },
                {
                    method: 'ethereumSignTransaction',
                    params: {
                        device: {
                            path: 'device-id:1',
                            instance: 1,
                            state: {
                                sessionId: '1',
                                staticSessionId: '1stTestnetAddress@device_id:0',
                            },
                            useEmptyPassphrase: true,
                        },
                        path: "m/44'/60'/0'/0/1",
                        transaction: {
                            to: '0xD523794C879D9eC028960a231F866758e405bE34',
                            value: '0x0',
                            chainId: 1,
                            nonce: '0x7',
                            gasLimit: '0x7ef40',
                            data: '0x76ec871c00000000000000000000000000000000000000000000000006f05b59d3b200000000000000000000000000000000000000000000000000000000000000000005000000000000000000000000000000000000000000000000000000000000006f',
                            maxFeePerGas: '0x4a817c800',
                            maxPriorityFeePerGas: '0x3b9aca00',
                        },
                    },
                },
            ],
            push: [
                {
                    method: 'pushTransaction',
                    params: {
                        tx: '0x02f874818913850b2d215740850b2d2318f8825e5694958c6abb69fef37cb1e8f1babb745da3bec78f86872386f26fc1000080c080a03e6f0a17f515ccfdfdd5d6320dcc006959e942b715e78a52decb5d93ffb97af5a02f45463634e03d918ac099db760b2ca47f9f1ba900d86bf670a21cb46c41ddbe',
                        coin: 'eth',
                        identity: '1stTestnetAddress@device_id:0',
                        disableAlternativeRPC: false,
                    },
                },
            ],
        },
        withdraw: {
            compose: [
                {
                    method: 'estimateFee',
                    params: {
                        coin: 'eth',
                        identity: '1stTestnetAddress@device_id:0',
                        request: {
                            blocks: [2],
                            specific: {
                                from: 'eth_claimable',
                                to: '0x7a7f0b3c23C23a31cFcb0c44709be70d4D545c6e',
                                value: '0x0',
                                data: '0x33986ffa',
                            },
                        },
                    },
                },
            ],
            sign: [
                {
                    method: 'getAccountInfo',
                    params: {
                        coin: 'eth',
                        identity: '1stTestnetAddress@device_id:0',
                        details: 'tokenBalances',
                        descriptor: 'eth_claimable',
                    },
                },
                {
                    method: 'getAccountInfo',
                    params: {
                        coin: 'eth',
                        descriptor: 'eth_claimable',
                        identity: '1stTestnetAddress@device_id:0',
                        details: 'basic',
                        confirmedNonce: true,
                    },
                },
                {
                    method: 'ethereumSignTransaction',
                    params: {
                        device: {
                            path: 'device-id:1',
                            instance: 1,
                            state: {
                                sessionId: '1',
                                staticSessionId: '1stTestnetAddress@device_id:0',
                            },
                            useEmptyPassphrase: true,
                        },
                        path: "m/44'/60'/0'/0/1",
                        transaction: {
                            to: '0x7a7f0b3c23C23a31cFcb0c44709be70d4D545c6e',
                            value: '0x0',
                            chainId: 1,
                            nonce: '0x7',
                            gasLimit: '0x7ef40',
                            data: '0x33986ffa',
                            maxFeePerGas: '0x4a817c800',
                            maxPriorityFeePerGas: '0x3b9aca00',
                        },
                    },
                },
            ],
            push: [
                {
                    method: 'pushTransaction',
                    params: {
                        tx: '0x02f874818913850b2d215740850b2d2318f8825e5694958c6abb69fef37cb1e8f1babb745da3bec78f86872386f26fc1000080c080a03e6f0a17f515ccfdfdd5d6320dcc006959e942b715e78a52decb5d93ffb97af5a02f45463634e03d918ac099db760b2ca47f9f1ba900d86bf670a21cb46c41ddbe',
                        coin: 'eth',
                        identity: '1stTestnetAddress@device_id:0',
                        disableAlternativeRPC: false,
                    },
                },
            ],
        },
    },
};
