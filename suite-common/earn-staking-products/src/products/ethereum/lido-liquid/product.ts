import type {
    FetchAccountDataParams,
    FetchProductInfoParams,
    GetAmountBoundsParams,
    GetPositionParams,
    StakingAccountData,
    StakingProductAdapter,
} from '@suite-common/earn-staking-common';
import { getLidoDeployment } from '@trezor/network-ethereum-suite-common';
import type { NetworkSymbol } from '@trezor/network-module-types';

import { getEthereumLidoLiquidProductAmountBounds } from './amountBounds';
import { broadcastLidoStep } from './broadcast';
import { composeLidoStep } from './compose';
import { createEthereumLidoLiquidProductDescriptor } from './descriptor';
import { planLidoOperation } from './plan';
import { getEthereumLidoLiquidProductPosition } from './position';
import {
    type EthereumLidoLiquidProductInfoDeps,
    fetchEthereumLidoLiquidProductInfo,
} from './productInfo';
import { signLidoStep } from './sign';
import { getEthereumLidoLiquidProductTransactions } from './transactions';
import type { EvmKitDeps } from '../../../kits/evm/types';
import { toStakingAmount } from '../../../utils/stakingAmounts';

// What the account's requests in the Lido withdrawal queue hold, in wei.
type FetchLidoWithdrawalBalances = (
    account: FetchAccountDataParams['account'],
) => Promise<{ unstaking: string; withdrawable: string }>;

export type EthereumLidoLiquidProductDeps = EthereumLidoLiquidProductInfoDeps &
    EvmKitDeps & {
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

    return {
        descriptor,
        fetchProductInfo,
        getPosition,
        getTransactions: ({ transactions }) =>
            getEthereumLidoLiquidProductTransactions({ transactions, deployment }),
        getAmountBounds,
        fetchAccountData,
        planOperation: params => planLidoOperation({ ...params, descriptor, deployment }),
        composeStep: params =>
            composeLidoStep({ ...params, deployment, limits: descriptor.limits }, deps),
        signStep: params => signLidoStep({ ...params, deployment }, deps),
        broadcastStep: params => broadcastLidoStep({ ...params, deployment }, deps),
    };
};
