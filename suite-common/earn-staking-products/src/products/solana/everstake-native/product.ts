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

import { getSolanaEverstakeNativeProductAmountBounds } from './amountBounds';
import { broadcastSolanaEverstakeNativeStep } from './broadcast';
import { composeSolanaEverstakeNativeStep } from './compose';
import { createSolanaEverstakeNativeProductDescriptor } from './descriptor';
import { planSolanaEverstakeNativeOperation } from './plan';
import { signSolanaEverstakeNativeStep } from './sign';
import type { SolanaKitDeps } from '../../../kits/solana/types';
import { getSolanaProductPosition } from '../position';
import { type SolanaProductInfoDeps, fetchSolanaProductInfo } from '../productInfo';
import { getSolanaProductTransactions } from '../utils';

export type SolanaEverstakeNativeProductDeps = SolanaProductInfoDeps & SolanaKitDeps;

export type CreateSolanaEverstakeNativeProductParams = SolanaEverstakeNativeProductDeps & {
    networkSymbol: NetworkSymbol;
    provider: StakingProvider;
    messageSystemFeatures: StakingProductDescriptor['messageSystemFeatures'];
    /** The Everstake SDK source of the app: '1' on desktop, '111' on mobile. */
    sdkSource: string;
};

export const createSolanaEverstakeNativeProduct = ({
    networkSymbol,
    provider,
    messageSystemFeatures,
    sdkSource,
    ...deps
}: CreateSolanaEverstakeNativeProductParams): StakingProductAdapter => {
    const voteAccounts =
        provider.status === 'active' ? (provider.identities[networkSymbol] ?? []) : [];
    const [validator] = voteAccounts;

    if (validator === undefined) {
        throw new Error(`${provider.id} has no ${networkSymbol} vote account`);
    }

    const descriptor = createSolanaEverstakeNativeProductDescriptor({
        networkSymbol,
        provider,
        messageSystemFeatures,
    });

    const fetchProductInfo = (params: FetchProductInfoParams) =>
        fetchSolanaProductInfo(deps, { ...params, networkSymbol });

    const getPosition = (params: GetPositionParams) =>
        getSolanaProductPosition({
            ...params,
            descriptor,
            provider,
            ownsVoteAccount: voteAccount =>
                voteAccount !== null && voteAccounts.includes(voteAccount),
        });

    const getAmountBounds = (params: GetAmountBoundsParams) =>
        getSolanaEverstakeNativeProductAmountBounds({ ...params, limits: descriptor.limits });

    const planOperation = (params: PlanOperationParams) =>
        planSolanaEverstakeNativeOperation({ ...params, descriptor, validator });

    const composeStep = (params: ComposeStepParams) =>
        composeSolanaEverstakeNativeStep(
            { ...params, validator, voteAccounts, sdkSource, limits: descriptor.limits },
            deps,
        );

    const signStep = (params: SignStepParams) =>
        signSolanaEverstakeNativeStep({ ...params, validator, voteAccounts, sdkSource }, deps);

    const broadcastStep = (params: BroadcastStepParams) =>
        broadcastSolanaEverstakeNativeStep(params, deps);

    return {
        descriptor,
        fetchProductInfo,
        getPosition,
        getTransactions: getSolanaProductTransactions,
        getAmountBounds,
        planOperation,
        composeStep,
        signStep,
        broadcastStep,
    };
};
