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

import type { SolanaKitDeps } from '../../../kits/solana/types';
import { broadcastSolanaStep } from '../broadcast';
import { composeSolanaStep } from '../compose';
import { planSolanaOperation } from '../plan';
import { getSolanaProductPosition } from '../position';
import { type SolanaProductInfoDeps, fetchSolanaProductInfo } from '../productInfo';
import { signSolanaStep } from '../sign';
import { getSolanaProductTransactions } from '../utils';
import { getSolanaEverstakeNativeProductAmountBounds } from './amountBounds';
import { createSolanaEverstakeNativeProductDescriptor } from './descriptor';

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
        planSolanaOperation({ ...params, descriptor, validator });

    const composeStep = (params: ComposeStepParams) =>
        composeSolanaStep(
            { ...params, validator, voteAccounts, sdkSource, limits: descriptor.limits },
            deps,
        );

    const signStep = (params: SignStepParams) =>
        signSolanaStep({ ...params, validator, voteAccounts, sdkSource }, deps);

    const broadcastStep = (params: BroadcastStepParams) => broadcastSolanaStep(params, deps);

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
