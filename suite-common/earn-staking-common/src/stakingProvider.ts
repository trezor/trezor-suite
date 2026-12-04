import {
    String,
    array,
    createType,
    discriminatedUnion,
    err,
    literal,
    object,
    ok,
    optional,
    record,
    regex,
    undefinedOr,
} from '@evolu/common';

import { safeParseUrl } from '@trezor/utils';

import { NetworkSymbol, NonEmptyString } from './primitiveSchemas';

export const STAKING_PROVIDER_ID_PATTERN = /^[a-z0-9][a-z0-9.-]*$/;

export const StakingProviderId = regex('StakingProviderId', STAKING_PROVIDER_ID_PATTERN)(String);

export type StakingProviderId = typeof StakingProviderId.Output;

// Evolu's Url accepts only the canonical form, which `https://everstake.com` without the trailing slash is not.
const StakingProviderUrl = createType(
    'StakingProviderUrl',
    String,
    value =>
        safeParseUrl(value) !== null
            ? ok(value)
            : err({ type: 'StakingProviderUrl' as const, value }),
    () => 'The value is not a URL.',
);

export const StakingProviderLinks = object({
    website: StakingProviderUrl,
    terms: optional(undefinedOr(StakingProviderUrl)),
});

export type StakingProviderLinks = typeof StakingProviderLinks.Output;

const stakingProviderBaseProps = {
    id: StakingProviderId,
    name: NonEmptyString,
    identities: record(NetworkSymbol, array(String)),
};

export const StakingProvider = discriminatedUnion(
    'status',
    object({
        ...stakingProviderBaseProps,
        status: literal('active'),
        links: StakingProviderLinks,
    }),
    object({
        ...stakingProviderBaseProps,
        status: literal('retired'),
        links: optional(undefinedOr(StakingProviderLinks)),
    }),
    object({
        ...stakingProviderBaseProps,
        status: literal('curated'),
        links: optional(undefinedOr(StakingProviderLinks)),
    }),
    object({ ...stakingProviderBaseProps, status: literal('external') }),
);

export type StakingProvider = typeof StakingProvider.Output;

export type StakingProviderStatus = StakingProvider['status'];
