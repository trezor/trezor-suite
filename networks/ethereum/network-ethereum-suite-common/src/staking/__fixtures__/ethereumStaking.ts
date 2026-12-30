import { ETH_NETWORK_ADDRESSES } from '../ethereumNetworkAddresses';

export const transformTxFixtures = [
    {
        description:
            'should transform transaction data, omit "from", and convert units correctly 1',
        tx: {
            data: '0x3a29dbae0000000000000000000000000000000000000000000000000000000000000001',
            from: '0xCe66A9577F4e2589c1D1547B75B7A2b0807cE0ed',
            gasLimit: 416102,
            to: ETH_NETWORK_ADDRESSES.hoodi.addressContractPool,
            value: '122222000000000000',
        },
        gasPrice: '50',
        nonce: '26',
        chainId: 1,
        result: {
            data: '0x3a29dbae0000000000000000000000000000000000000000000000000000000000000001',
            gasLimit: '0x65966',
            gasPrice: '0xba43b7400',
            nonce: '0x1a',
            chainId: 1,
            to: ETH_NETWORK_ADDRESSES.hoodi.addressContractPool,
            value: '0x1b23842edbce000',
        },
    },
    {
        description:
            'should transform transaction data, omit "from", and convert units correctly 2',
        tx: {
            data: '0x3a29dbae0000000000000000000000000000000000000000000000000000000000000001',
            from: '0xCe66A9577F4e2589c1D1547B75B7A2b0807cE0ed',
            gasLimit: 300000,
            to: ETH_NETWORK_ADDRESSES.hoodi.addressContractPool,
            value: '10000',
        },
        gasPrice: '1',
        nonce: '1',
        chainId: 1,
        result: {
            data: '0x3a29dbae0000000000000000000000000000000000000000000000000000000000000001',
            gasLimit: '0x493e0',
            gasPrice: '0x3b9aca00',
            nonce: '0x1',
            chainId: 1,
            to: ETH_NETWORK_ADDRESSES.hoodi.addressContractPool,
            value: '0x2710',
        },
    },
];

export const getStakeFormsDefaultValuesFixture = [
    {
        description: 'should return default values for stake forms',
        args: {
            address: '0xfB0bc552ab5Fa1971E8530852753c957e29eEEFC',
            stakeType: 'stake',
            amount: '0.1',
        },
        result: {
            fiatInput: '',
            cryptoInput: '0.1',
            outputs: [
                {
                    address: '0xfB0bc552ab5Fa1971E8530852753c957e29eEEFC',
                    amount: '0.1',
                    type: 'payment',
                    fiat: '',
                    currency: { value: 'usd', label: 'USD' },
                    token: null,
                    label: '',
                },
            ],
            options: ['broadcast'],
            stakeType: 'stake',
            ethereumNonce: '',
            transactionData: '',
            estimatedFeeLimit: undefined,
            feeLimit: '',
            feePerUnit: '',
            selectedFee: undefined,
            isCoinControlEnabled: false,
            hasCoinControlBeenOpened: false,
            selectedUtxos: [],
        },
    },
    {
        description:
            'should return default values for stake forms with empty amount when amount is invalid',
        args: {
            address: '0xfB0bc552ab5Fa1971E8530852753c957e29eEEFC',
            stakeType: 'stake',
            amount: undefined,
        },
        result: {
            fiatInput: '',
            cryptoInput: '', // empty amount
            outputs: [
                {
                    address: '0xfB0bc552ab5Fa1971E8530852753c957e29eEEFC',
                    amount: '', // empty amount
                    type: 'payment',
                    fiat: '',
                    currency: { value: 'usd', label: 'USD' },
                    token: null,
                    label: '',
                },
            ],
            options: ['broadcast'],
            stakeType: 'stake',
            ethereumNonce: '',
            transactionData: '',
            estimatedFeeLimit: undefined,
            feeLimit: '',
            feePerUnit: '',
            selectedFee: undefined,
            isCoinControlEnabled: false,
            hasCoinControlBeenOpened: false,
            selectedUtxos: [],
        },
    },
];

export const getEthNetworkForWalletSdkFixture = [
    {
        description: 'should return "hoodi" for "thod"',
        args: {
            symbol: 'thod' as const,
        },
        result: 'hoodi',
    },
    {
        description: 'should return "mainnet" for "eth"',
        args: {
            symbol: 'eth' as const,
        },
        result: 'mainnet',
    },
    {
        description: 'should return null for undefined',
        args: {
            symbol: undefined,
        },
        result: null,
    },
    {
        description: 'should return null for an unknown symbol',
        args: {
            symbol: 'unknown' as const,
        },
        result: null,
    },
    {
        description: 'should return null for a non-staking network symbol',
        args: {
            symbol: 'btc' as const,
        },
        result: null,
    },
];

export const getInstantStakeTypeFixture = [
    {
        description: 'should return "stake" for valid instant stake transfer (mainnet)',
        args: {
            internalTransfer: {
                from: ETH_NETWORK_ADDRESSES.mainnet.addressContractPool,
                to: ETH_NETWORK_ADDRESSES.mainnet.addressContractWithdrawTreasury,
            },
            address: 'address',
            symbol: 'eth' as const,
        },
        result: 'stake',
    },
    {
        description: 'should return "stake" for valid instant stake transfer (hoodi)',
        args: {
            internalTransfer: {
                from: ETH_NETWORK_ADDRESSES.hoodi.addressContractPool,
                to: ETH_NETWORK_ADDRESSES.hoodi.addressContractWithdrawTreasury,
            },
            address: 'address',
            symbol: 'thod' as const,
        },
        result: 'stake',
    },
    {
        description: 'should return "unstake" for valid instant unstake transfer (mainnet)',
        args: {
            internalTransfer: {
                from: ETH_NETWORK_ADDRESSES.mainnet.addressContractPool,
                to: 'address',
            },
            address: 'address',
            symbol: 'eth' as const,
        },
        result: 'unstake',
    },
    {
        description: 'should return "unstake" for valid instant unstake transfer (hoodi)',
        args: {
            internalTransfer: {
                from: ETH_NETWORK_ADDRESSES.hoodi.addressContractPool,
                to: 'address',
            },
            address: 'address',
            symbol: 'thod' as const,
        },
        result: 'unstake',
    },
    {
        description: 'should return "claim" for valid claim transfer (mainnet)',
        args: {
            internalTransfer: {
                from: ETH_NETWORK_ADDRESSES.mainnet.addressContractWithdrawTreasury,
                to: 'address',
            },
            address: 'address',
            symbol: 'eth' as const,
        },
        result: 'claim',
    },
    {
        description: 'should return "claim" for valid claim transfer (hoodi)',
        args: {
            internalTransfer: {
                from: ETH_NETWORK_ADDRESSES.hoodi.addressContractWithdrawTreasury,
                to: 'address',
            },
            address: 'address',
            symbol: 'thod' as const,
        },
        result: 'claim',
    },
    {
        description: 'should return null for invalid transaction',
        args: {
            internalTransfer: {
                from: 'unknown',
                to: 'unknown',
            },
            address: 'address',
            symbol: 'eth' as const,
        },
        result: null,
    },
    {
        description:
            'should return null for an unsupported network symbol even if addresses match mainnet contracts',
        args: {
            internalTransfer: {
                from: ETH_NETWORK_ADDRESSES.mainnet.addressContractPool,
                to: ETH_NETWORK_ADDRESSES.mainnet.addressContractWithdrawTreasury,
            },
            address: 'address',
            symbol: 'pol' as const,
        },
        result: null,
    },
];

export const getChangedInternalTxFixture = [
    {
        description: 'should return null for no selectedAccountAddress or symbol',
        args: {
            prevTxs: [],
            currentTxs: [],
            selectedAccountAddress: undefined,
            symbol: undefined,
        },
        result: null,
    },
    {
        description: 'should return null for no changed transaction',
        args: {
            prevTxs: [
                { type: 'sent', txid: '1', internalTransfers: [] },
                { type: 'sent', txid: '2', internalTransfers: [] },
            ],
            currentTxs: [
                { type: 'sent', txid: '3', internalTransfers: [] },
                { type: 'sent', txid: '4', internalTransfers: [] },
            ],
            selectedAccountAddress: 'address',
            symbol: 'eth' as const,
        },
        result: null,
    },
    {
        description: 'should return the changed internal transaction',
        args: {
            prevTxs: [
                { type: 'sent', txid: '1', internalTransfers: [] },
                { type: 'sent', txid: '2', internalTransfers: [] },
            ],
            currentTxs: [
                {
                    type: 'sent',
                    txid: '1',
                    internalTransfers: [
                        {
                            from: ETH_NETWORK_ADDRESSES.mainnet.addressContractPool,
                            to: ETH_NETWORK_ADDRESSES.mainnet.addressContractWithdrawTreasury,
                            type: 'external',
                            amount: '1',
                        },
                    ],
                },
                { type: 'sent', txid: '2', internalTransfers: [] },
            ],
            selectedAccountAddress: 'address',
            symbol: 'eth' as const,
        },
        result: {
            from: ETH_NETWORK_ADDRESSES.mainnet.addressContractPool,
            to: ETH_NETWORK_ADDRESSES.mainnet.addressContractWithdrawTreasury,
            type: 'external',
            amount: '1',
        },
    },
];

export const simulateUnstakeFixture = [
    {
        description: 'should return null for no coin, from, or data',
        args: {
            amount: undefined,
            from: undefined,
            symbol: undefined,
        },
        blockchainEvmRpcCallResult: {},
        result: null,
    },
    {
        description: 'should return approximated amount for valid inputs',
        args: {
            amount: '0.1',
            from: '0xfB0bc552ab5Fa1971E8530852753c957e29eEEFC',
            to: ETH_NETWORK_ADDRESSES.hoodi.addressContractPool,
            symbol: 'eth',
        },
        blockchainEvmRpcCallResult: {
            success: true,
            payload: { data: '0x000000000000000000000000000000000000000000000000016345785d8a0000' },
        },
        result: '0.1', // 0.1 eth
    },
];
