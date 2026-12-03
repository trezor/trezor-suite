import { type YieldDtoV2 } from '@suite-common/earn-stablecoin-api';
import { type Account } from '@suite-common/wallet-types';

export type EarnLayoutInvalidReason =
    | 'missing-route-params'
    | 'missing-account'
    | 'missing-vault'
    | 'missing-product'
    | 'network-mismatch'
    | 'token-mismatch'
    | 'firmware-not-supported'
    | 'yield-opportunities-error';

export type EarnRouteAccountFailure =
    { kind: 'account-not-loaded'; account: Account } | { kind: 'discovery-error' };

export type EarnLayoutState =
    | { status: 'loading' }
    | { status: 'invalid'; reason: EarnLayoutInvalidReason }
    | { status: 'account-failed'; failure: EarnRouteAccountFailure }
    | { status: 'valid'; account: Account; vault: YieldDtoV2 };

export type EarnLayoutFallbackState = Exclude<EarnLayoutState, { status: 'valid' }>;
