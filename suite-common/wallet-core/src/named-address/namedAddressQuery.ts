import { type NamedAddressSupport } from '@suite-common/networks';

/**
 * Matches the window `useDebouncedValue` applies inside the hook (see `useDebounce`), so the
 * hook and the form validator settle on the same value and share one fetch.
 */
export const NAMED_ADDRESS_RESOLVE_DEBOUNCE_MS = 300;

export type ResolveMode = 'forward' | 'reverse' | 'idle';

export const getResolveMode = (support: NamedAddressSupport, value: string): ResolveMode => {
    if (!support.isSupported) return 'idle';
    if (support.isNameLike(value)) return 'forward';
    if (support.resolver.isAddressLike(value)) return 'reverse';

    return 'idle';
};

export type ResolveState = {
    mode: ResolveMode;
    isFetching: boolean;
    isSuccess: boolean;
    isError: boolean;
};

// Stays `null` until a lookup settles, so a value the user abandoned mid-typing is never counted.
export const getSettledResolveDirection = ({
    mode,
    isFetching,
    isSuccess,
    isError,
}: ResolveState): 'direct' | 'reverse' | null => {
    if (isFetching || !(isSuccess || isError)) return null;
    if (mode === 'forward') return 'direct';
    if (mode === 'reverse') return 'reverse';

    return null;
};
