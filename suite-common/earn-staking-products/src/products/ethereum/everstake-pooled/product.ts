import type {
    BroadcastStepParams,
    ComposeStepParams,
    FetchProductInfoParams,
    GetAmountBoundsParams,
    GetPositionParams,
    GetTransactionsParams,
    PlanOperationParams,
    SignStepParams,
    StakingProductAdapter,
} from '@suite-common/earn-staking-common';
import type { NetworkSymbol } from '@trezor/network-module-types';

import { getEthereumEverstakePooledProductAmountBounds } from './amountBounds';
import { broadcastEthereumEverstakePooledStep } from './broadcast';
import { composeEthereumEverstakePooledStep } from './compose';
import { getEverstakePoolDeployment } from './deployments';
import { createEthereumEverstakePooledProductDescriptor } from './descriptor';
import { planEthereumEverstakePooledOperation } from './plan';
import { getEthereumEverstakePooledProductPosition } from './position';
import {
    type EthereumEverstakePooledProductInfoDeps,
    fetchEthereumEverstakePooledProductInfo,
} from './productInfo';
import { signEthereumEverstakePooledStep } from './sign';
import { getEthereumEverstakePooledProductTransactions } from './utils';
import type { EvmKitDeps } from '../../../kits/evm/types';

export type EthereumEverstakePooledProductDeps = EthereumEverstakePooledProductInfoDeps &
    EvmKitDeps;

export type CreateEthereumEverstakePooledProductParams = EthereumEverstakePooledProductDeps & {
    networkSymbol: NetworkSymbol;
    /** The Everstake SDK source of the app: '1' on desktop, '111' on mobile. */
    sdkSource: string;
};

export const createEthereumEverstakePooledProduct = ({
    networkSymbol,
    sdkSource,
    ...deps
}: CreateEthereumEverstakePooledProductParams): StakingProductAdapter => {
    const deployment = getEverstakePoolDeployment(networkSymbol);

    const descriptor = createEthereumEverstakePooledProductDescriptor({
        networkSymbol,
        deployment,
    });

    const { poolAddress, withdrawTreasuryAddress, accountingAddress } = deployment;

    const fetchProductInfo = (params: FetchProductInfoParams) =>
        fetchEthereumEverstakePooledProductInfo(deps, { ...params, networkSymbol });

    const getPosition = (params: GetPositionParams) =>
        getEthereumEverstakePooledProductPosition({
            productId: descriptor.id,
            poolAddress,
            withdrawTreasuryAddress,
            accountingAddress,
            ...params,
        });

    const getTransactions = (params: GetTransactionsParams) =>
        getEthereumEverstakePooledProductTransactions({
            ...params,
            poolAddress,
            accountingAddress,
        });

    const getAmountBounds = (params: GetAmountBoundsParams) =>
        getEthereumEverstakePooledProductAmountBounds({ ...params, limits: descriptor.limits });

    const planOperation = (params: PlanOperationParams) =>
        planEthereumEverstakePooledOperation({ ...params, productId: descriptor.id, deployment });

    const composeStep = (params: ComposeStepParams) =>
        composeEthereumEverstakePooledStep(
            { ...params, deployment, sdkSource, limits: descriptor.limits },
            deps,
        );

    const signStep = (params: SignStepParams) =>
        signEthereumEverstakePooledStep({ ...params, deployment, sdkSource }, deps);

    const broadcastStep = (params: BroadcastStepParams) =>
        broadcastEthereumEverstakePooledStep(params, deps);

    return {
        descriptor,
        fetchProductInfo,
        getPosition,
        getTransactions,
        getAmountBounds,
        planOperation,
        composeStep,
        signStep,
        broadcastStep,
    };
};
