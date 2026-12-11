import {
    type CardanoStakingApi,
    type EthereumStakingApi,
    type SolanaStakingApi,
    type TronStakingApi,
    createCardanoStakingApi,
    createEthereumStakingApi,
    createSolanaStakingApi,
    createTronStakingApi,
    reportTronVoteTxid,
} from '@suite-common/earn-staking-api';
import type {
    StakingErrorReporterDep,
    StakingPlatform,
    StakingProductAdapter,
} from '@suite-common/earn-staking-common';
import type { QueryClientDep } from '@suite-common/react-query';
import type { GetTrezorBlockchainDep } from '@trezor/blockchain-core';
import type { GetTrezorConnectDep } from '@trezor/connect-common';
import { EVERSTAKE_SDK_SOURCE } from '@trezor/network-ethereum-suite-common';
import { asNetworkSymbol } from '@trezor/network-module-types';

import type { GetBlockchainUrlDep } from './deps';
import type { CardanoKitDeps } from './kits/cardano/types';
import type { EvmKitDeps } from './kits/evm/types';
import type { SolanaKitDeps } from './kits/solana/types';
import type { TronKitDeps } from './kits/tron/types';
import { createCardanoEverstakeNativeProduct } from './products/cardano/everstake-native/product';
import { createCardanoExternalNativeProduct } from './products/cardano/external-native/product';
import { createCardanoFivebinariesNativeProduct } from './products/cardano/fivebinaries-native/product';
import {
    CARDANO_EVERSTAKE_NATIVE_MESSAGE_SYSTEM_FEATURES,
    CARDANO_STAKING_MESSAGE_SYSTEM_FEATURES,
} from './products/cardano/messageSystemFeatures';
import { createEthereumEverstakePooledProduct } from './products/ethereum/everstake-pooled/product';
import {
    type EthereumLidoLiquidProductDeps,
    createEthereumLidoLiquidProduct,
} from './products/ethereum/lido-liquid/product';
import { SOLANA_EVERSTAKE_NATIVE_PRODUCT_MESSAGE_SYSTEM_FEATURES } from './products/solana/everstake-native/messageSystemFeatures';
import { createSolanaEverstakeNativeProduct } from './products/solana/everstake-native/product';
import { createSolanaExternalNativeProduct } from './products/solana/external-native/product';
import type { TronVoteReportDeps } from './products/tron/native/broadcast';
import { TRON_NATIVE_PRODUCT_MESSAGE_SYSTEM_FEATURES } from './products/tron/native/messageSystemFeatures';
import { createTronNativeProduct } from './products/tron/native/product';
import { everstakeProvider } from './providers/everstake';
import { fivebinariesProvider } from './providers/fivebinaries';
import { luganodesProvider } from './providers/luganodes';
import { p2pProvider } from './providers/p2p';
import { getStakingProvider } from './providers/stakingProviders';

type EthereumStakingProductsDeps = EthereumStakingApi &
    EvmKitDeps & {
        sdkSource: string;
    };

// A factory that takes deps names its service: the repo's DI lint rule asks for the alias.
type EthereumStakingProducts = readonly StakingProductAdapter[];

const createEthereumStakingProducts = (
    deps: EthereumStakingProductsDeps,
): EthereumStakingProducts => [
    createEthereumEverstakePooledProduct({ networkSymbol: asNetworkSymbol('eth'), ...deps }),
    createEthereumEverstakePooledProduct({ networkSymbol: asNetworkSymbol('thod'), ...deps }),
];

type SolanaStakingProductsDeps = SolanaStakingApi &
    SolanaKitDeps & {
        sdkSource: string;
    };

type SolanaStakingProducts = readonly StakingProductAdapter[];

const createSolanaStakingProducts = (deps: SolanaStakingProductsDeps): SolanaStakingProducts => [
    createSolanaEverstakeNativeProduct({
        networkSymbol: asNetworkSymbol('sol'),
        provider: everstakeProvider,
        messageSystemFeatures: SOLANA_EVERSTAKE_NATIVE_PRODUCT_MESSAGE_SYSTEM_FEATURES,
        ...deps,
    }),
    createSolanaExternalNativeProduct({
        networkSymbol: asNetworkSymbol('sol'),
        managedProviders: [everstakeProvider],
    }),
    createSolanaEverstakeNativeProduct({
        networkSymbol: asNetworkSymbol('dsol'),
        provider: everstakeProvider,
        messageSystemFeatures: {},
        ...deps,
    }),
    createSolanaExternalNativeProduct({
        networkSymbol: asNetworkSymbol('dsol'),
        managedProviders: [everstakeProvider],
    }),
];

type CardanoStakingProductsDeps = CardanoStakingApi & CardanoKitDeps;

type CardanoStakingProducts = readonly StakingProductAdapter[];

const createCardanoStakingProducts = (deps: CardanoStakingProductsDeps): CardanoStakingProducts => {
    const managedProducts = [
        createCardanoEverstakeNativeProduct({
            networkSymbol: asNetworkSymbol('ada'),
            provider: everstakeProvider,
            messageSystemFeatures: CARDANO_EVERSTAKE_NATIVE_MESSAGE_SYSTEM_FEATURES,
            ...deps,
        }),
        createCardanoFivebinariesNativeProduct({
            networkSymbol: asNetworkSymbol('ada'),
            provider: fivebinariesProvider,
            messageSystemFeatures: CARDANO_STAKING_MESSAGE_SYSTEM_FEATURES,
            getTrezorConnect: deps.getTrezorConnect,
            getTrezorBlockchain: deps.getTrezorBlockchain,
        }),
    ];

    const managedProviders = managedProducts.map(({ descriptor }) =>
        getStakingProvider(descriptor.providerId),
    );

    // A stake key delegates to one pool, so the external product
    // owns exactly the pools the products above do not.
    const externalProduct = createCardanoExternalNativeProduct({
        networkSymbol: asNetworkSymbol('ada'),
        managedProviders,
        messageSystemFeatures: CARDANO_STAKING_MESSAGE_SYSTEM_FEATURES,
        getTrezorConnect: deps.getTrezorConnect,
        getTrezorBlockchain: deps.getTrezorBlockchain,
    });

    return [...managedProducts, externalProduct];
};

type TronStakingProductsDeps = TronStakingApi & TronKitDeps & TronVoteReportDeps;

type TronStakingProducts = readonly StakingProductAdapter[];

const createTronStakingProducts = (deps: TronStakingProductsDeps): TronStakingProducts => [
    createTronNativeProduct({
        networkSymbol: asNetworkSymbol('trx'),
        providers: [luganodesProvider, p2pProvider],
        messageSystemFeatures: TRON_NATIVE_PRODUCT_MESSAGE_SYSTEM_FEATURES,
        ...deps,
    }),
];

export type StakingProductsConnectMethod =
    | 'ethereumSignTransaction'
    | 'solanaSignTransaction'
    | 'cardanoComposeTransaction'
    | 'cardanoSignTransaction'
    | 'tronComposeTransaction'
    | 'tronSignTransaction';

export type StakingProductsBlockchainMethod =
    'estimateFee' | 'evmRpcCall' | 'getAccountInfo' | 'getInfo' | 'pushTransaction';

export type StakingProductsCompositionRootDeps = QueryClientDep &
    GetTrezorConnectDep<StakingProductsConnectMethod> &
    GetTrezorBlockchainDep<StakingProductsBlockchainMethod> &
    GetBlockchainUrlDep &
    StakingErrorReporterDep & {
        platform: StakingPlatform;
        lido?: Omit<EthereumLidoLiquidProductDeps, 'getTrezorBlockchain' | 'getTrezorConnect'>;
    };

export const createStakingProductsCompositionRoot = (
    deps: StakingProductsCompositionRootDeps,
): readonly StakingProductAdapter[] => [
    ...createEthereumStakingProducts({
        ...createEthereumStakingApi(deps),
        getTrezorConnect: deps.getTrezorConnect,
        getTrezorBlockchain: deps.getTrezorBlockchain,
        sdkSource: EVERSTAKE_SDK_SOURCE[deps.platform],
    }),
    ...(deps.lido
        ? [
              createEthereumLidoLiquidProduct({
                  networkSymbol: asNetworkSymbol('eth'),
                  getTrezorBlockchain: deps.getTrezorBlockchain,
                  getTrezorConnect: deps.getTrezorConnect,
                  ...deps.lido,
              }),
          ]
        : []),
    ...createSolanaStakingProducts({
        ...createSolanaStakingApi(deps),
        getTrezorConnect: deps.getTrezorConnect,
        getTrezorBlockchain: deps.getTrezorBlockchain,
        getBlockchainUrl: deps.getBlockchainUrl,
        sdkSource: EVERSTAKE_SDK_SOURCE[deps.platform],
    }),
    ...createCardanoStakingProducts({
        ...createCardanoStakingApi(deps),
        getTrezorConnect: deps.getTrezorConnect,
        getTrezorBlockchain: deps.getTrezorBlockchain,
    }),
    ...createTronStakingProducts({
        ...createTronStakingApi(deps),
        getTrezorConnect: deps.getTrezorConnect,
        getTrezorBlockchain: deps.getTrezorBlockchain,
        reportTronVoteTxid,
        errorReporter: deps.errorReporter,
    }),
];
