import type {
    FetchAccountDataParams,
    FetchProductInfoParams,
    GetAmountBoundsParams,
    GetPositionParams,
    StakingAccountData,
    StakingPositionAccount,
    StakingProductAdapter,
} from '@suite-common/earn-staking-common';
import { getLidoDeployment } from '@trezor/network-ethereum-suite-common';
import type { NetworkSymbol } from '@trezor/network-module-types';

import { getEthereumLidoLiquidProductAmountBounds } from './amountBounds';
import { createEthereumLidoLiquidProductDescriptor } from './descriptor';
import { getEthereumLidoLiquidProductPosition } from './position';
import {
    type EthereumLidoLiquidProductInfoDeps,
    fetchEthereumLidoLiquidProductInfo,
} from './productInfo';
import { getEthereumLidoLiquidProductTransactions } from './transactions';
import { toStakingAmount } from '../../../utils/stakingAmounts';
import { createUnimplementedStakingOperations } from '../../unimplementedStakingOperations';

// What the account's requests in the Lido withdrawal queue hold, in wei.
type FetchLidoWithdrawalBalances = (
    account: StakingPositionAccount,
) => Promise<{ unstaking: string; withdrawable: string }>;

export type EthereumLidoLiquidProductDeps = EthereumLidoLiquidProductInfoDeps & {
    fetchWithdrawalBalances: FetchLidoWithdrawalBalances;
};

export type CreateEthereumLidoLiquidProductParams = EthereumLidoLiquidProductDeps & {
    networkSymbol: NetworkSymbol;
};

export const createEthereumLidoLiquidProduct = ({
    networkSymbol,
    ...deps
}: CreateEthereumLidoLiquidProductParams): StakingProductAdapter => {
    const deployment = getLidoDeployment(networkSymbol);

    if (deployment === null) {
        throw new Error(`Lido has no contracts on ${networkSymbol}`);
    }

    const descriptor = createEthereumLidoLiquidProductDescriptor({ networkSymbol });

    const fetchProductInfo = (params: FetchProductInfoParams) =>
        fetchEthereumLidoLiquidProductInfo(deps, { ...params, networkSymbol, deployment });

    // The withdrawal requests are kept by the queue contract, not by the account.
    const fetchAccountData = async ({
        account,
    }: FetchAccountDataParams): Promise<StakingAccountData> => {
        const { unstaking, withdrawable } = await deps.fetchWithdrawalBalances(account);

        return {
            kind: 'withdrawal-queue',
            unstaking: toStakingAmount(unstaking),
            withdrawable: toStakingAmount(withdrawable),
        };
    };

    const getPosition = (params: GetPositionParams) =>
        getEthereumLidoLiquidProductPosition({ productId: descriptor.id, deployment, ...params });

    const getAmountBounds = (params: GetAmountBoundsParams) =>
        getEthereumLidoLiquidProductAmountBounds({ ...params, limits: descriptor.limits });

    // The flows compose, sign and broadcast through their own thunks until the product kit lands.
    const operations = createUnimplementedStakingOperations();

    return {
        descriptor,
        fetchProductInfo,
        getPosition,
        getTransactions: getEthereumLidoLiquidProductTransactions,
        getAmountBounds,
        fetchAccountData,
        ...operations,
    };
};
