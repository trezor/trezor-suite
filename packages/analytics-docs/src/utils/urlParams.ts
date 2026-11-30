import { EVENT_STATUSES, type EventStatus } from '@suite-common/analytics';
import { isArrayMember } from '@trezor/utils';

import { type AllPlatform, type Sort, allPlatforms, sorts } from '../types';
import { normalizeStatuses } from './filterUtils';

const STATUS_PARAM_SEPARATOR = ',';

export const parseStatusesParam = (value: string | null): EventStatus[] => {
    const statuses = (value ?? '')
        .split(STATUS_PARAM_SEPARATOR)
        .filter(status => isArrayMember(status, EVENT_STATUSES));

    return statuses.length > 0 ? normalizeStatuses(statuses) : [...EVENT_STATUSES];
};

export const serializeStatusesParam = (statuses: readonly EventStatus[]): string | undefined => {
    const normalized = normalizeStatuses(statuses);

    return normalized.length === EVENT_STATUSES.length
        ? undefined
        : normalized.join(STATUS_PARAM_SEPARATOR);
};

export type UrlParams = {
    query: string;
    platform: AllPlatform;
    sort: Sort;
    version: string;
    statuses: EventStatus[];
    sidebarOpen: boolean;
    liveLogOpen: boolean;
};

export const getParamsFromUrl = (): UrlParams => {
    const params = new URLSearchParams(typeof window !== 'undefined' ? window.location.search : '');

    const platformParam = params.get('platform') as AllPlatform;
    const sortParam = params.get('sort') as Sort;
    const sidebarParam = params.get('sidebar');
    const liveLogParam = params.get('liveLog');

    return {
        query: params.get('q') ?? '',
        platform: allPlatforms.includes(platformParam) ? platformParam : 'all',
        sort: sorts.includes(sortParam) ? sortParam : 'az',
        version: params.get('version') ?? 'all',
        statuses: parseStatusesParam(params.get('status')),
        sidebarOpen: sidebarParam === 'true',
        liveLogOpen: liveLogParam === 'true',
    };
};

export const updateUrl = (
    query: string,
    platform: string,
    sort: string,
    version: string,
    statuses: readonly EventStatus[],
    sidebarOpen?: boolean,
    liveLogOpen?: boolean,
): void => {
    if (typeof window === 'undefined') return;

    const params = new URLSearchParams();
    if (query) params.set('q', query);
    if (platform !== 'all') params.set('platform', platform);
    if (sort !== 'az') params.set('sort', sort);
    if (version !== 'all') params.set('version', version);
    const statusesParam = serializeStatusesParam(statuses);
    if (statusesParam) params.set('status', statusesParam);
    if (sidebarOpen) params.set('sidebar', 'true');
    if (liveLogOpen) params.set('liveLog', 'true');
    const search = params.toString();
    const url = search ? `${window.location.pathname}?${search}` : window.location.pathname;

    const { hash } = window.location;

    window.history.replaceState(null, '', `${url}${hash}`);
};
