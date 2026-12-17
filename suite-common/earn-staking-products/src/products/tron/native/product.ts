import type {
    BroadcastStepParams,
    ComposeStepParams,
    FetchProductInfoParams,
    GetAmountBoundsParams,
    GetPositionParams,
    PlanOperationParams,
    SignStepParams,
    StakingProductAdapter,
    StakingProductDescriptor,
    StakingProvider,
} from '@suite-common/earn-staking-common';
import type { NetworkSymbol } from '@trezor/network-module-types';

import { getTronNativeProductAmountBounds } from './amountBounds';
import { type TronVoteReportDeps, broadcastTronNativeStep } from './broadcast';
import { composeTronNativeStep } from './compose';
import { createTronNativeProductDescriptor } from './descriptor';
import { planTronNativeOperation } from './plan';
import { getTronNativeProductPosition } from './position';
import { type TronNativeProductInfoDeps, fetchTronNativeProductInfo } from './productInfo';
import { signTronNativeStep } from './sign';
import { getTronNativeProductTransactions, getTronSuperRepresentatives } from './utils';
import type { TronKitDeps } from '../../../kits/tron/types';

export type TronNativeProductDeps = TronNativeProductInfoDeps & TronKitDeps & TronVoteReportDeps;

export type CreateTronNativeProductParams = TronNativeProductDeps & {
    networkSymbol: NetworkSymbol;
    providers: readonly StakingProvider[];
    messageSystemFeatures: StakingProductDescriptor['messageSystemFeatures'];
};

export const createTronNativeProduct = ({
    networkSymbol,
    providers,
    messageSystemFeatures,
    ...deps
}: CreateTronNativeProductParams): StakingProductAdapter => {
    const superRepresentatives = getTronSuperRepresentatives({ networkSymbol, providers });

    if (superRepresentatives.length === 0) {
        throw new Error(`no ${networkSymbol} super representative to vote for`);
    }

    const descriptor = createTronNativeProductDescriptor({ networkSymbol, messageSystemFeatures });

    const fetchProductInfo = (params: FetchProductInfoParams) =>
        fetchTronNativeProductInfo(deps, { ...params, superRepresentatives });

    const getPosition = (params: GetPositionParams) =>
        getTronNativeProductPosition({ ...params, descriptor, superRepresentatives });

    const getAmountBounds = (params: GetAmountBoundsParams) =>
        getTronNativeProductAmountBounds({ ...params, limits: descriptor.limits });

    const planOperation = (params: PlanOperationParams) =>
        planTronNativeOperation({ ...params, descriptor, superRepresentatives });

    const composeStep = (params: ComposeStepParams) =>
        composeTronNativeStep({ ...params, getPosition }, deps);

    const signStep = (params: SignStepParams) =>
        signTronNativeStep({ ...params, getPosition }, deps);

    const broadcastStep = (params: BroadcastStepParams) => broadcastTronNativeStep(params, deps);

    return {
        descriptor,
        fetchProductInfo,
        getPosition,
        getTransactions: getTronNativeProductTransactions,
        getAmountBounds,
        planOperation,
        composeStep,
        signStep,
        broadcastStep,
    };
};
