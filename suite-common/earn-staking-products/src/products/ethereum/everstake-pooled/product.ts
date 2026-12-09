import type {
    FetchProductInfoParams,
    GetAmountBoundsParams,
    GetPositionParams,
    GetTransactionsParams,
    StakingProductAdapter,
} from '@suite-common/earn-staking-common';
import type { NetworkSymbol } from '@trezor/network-module-types';

import { getEthereumEverstakePooledProductAmountBounds } from './amountBounds';
import { getEverstakePoolDeployment } from './deployments';
import { createEthereumEverstakePooledProductDescriptor } from './descriptor';
import { getEthereumEverstakePooledProductPosition } from './position';
import {
    type EthereumEverstakePooledProductInfoDeps,
    fetchEthereumEverstakePooledProductInfo,
} from './productInfo';
import { getEthereumEverstakePooledProductTransactions } from './utils';
import { createUnimplementedStakingOperations } from '../../unimplementedStakingOperations';

export type EthereumEverstakePooledProductDeps = EthereumEverstakePooledProductInfoDeps;

export type CreateEthereumEverstakePooledProductParams = EthereumEverstakePooledProductDeps & {
    networkSymbol: NetworkSymbol;
};

export const createEthereumEverstakePooledProduct = ({
    networkSymbol,
    ...deps
}: CreateEthereumEverstakePooledProductParams): StakingProductAdapter => {
    const deployment = getEverstakePoolDeployment(networkSymbol);

    const descriptor = createEthereumEverstakePooledProductDescriptor({
        networkSymbol,
        deployment,
    });

    const { poolAddress, withdrawTreasuryAddress } = deployment;

    const fetchProductInfo = (params: FetchProductInfoParams) =>
        fetchEthereumEverstakePooledProductInfo(deps, { ...params, networkSymbol });

    const getPosition = (params: GetPositionParams) =>
        getEthereumEverstakePooledProductPosition({
            productId: descriptor.id,
            poolAddress,
            withdrawTreasuryAddress,
            ...params,
        });

    const getTransactions = (params: GetTransactionsParams) =>
        getEthereumEverstakePooledProductTransactions({
            ...params,
            transactions: params.transactions,
        });

    const getAmountBounds = (params: GetAmountBoundsParams) =>
        getEthereumEverstakePooledProductAmountBounds({ ...params, limits: descriptor.limits });

    const operations = createUnimplementedStakingOperations();

    return {
        descriptor,
        fetchProductInfo,
        getPosition,
        getTransactions,
        getAmountBounds,
        ...operations,
    };
};
