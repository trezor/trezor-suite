import {
    FETCH_CHECK_INTERVAL_IN_MS,
    FETCH_CHECK_INTERVAL_IN_MS_MOBILE,
    FETCH_INTERVAL_IN_MS,
    FETCH_INTERVAL_IN_MS_MOBILE,
} from './constants';

type IsConfigFetchDueParams = {
    now: number;
    isMobile: boolean;
    /** The local config is bundled, so it is never fetched and a switch to it applies at once. */
    isLocalConfig: boolean;
    lastFetchTimestamp: number;
};

export const isConfigFetchDue = ({
    isLocalConfig,
    lastFetchTimestamp,
    now,
    isMobile,
}: IsConfigFetchDueParams) => {
    if (isLocalConfig) {
        return true;
    }

    const fetchInterval = isMobile ? FETCH_INTERVAL_IN_MS_MOBILE : FETCH_INTERVAL_IN_MS;

    return now >= lastFetchTimestamp + fetchInterval;
};

export const getConfigCheckInterval = (isMobile: boolean) =>
    isMobile ? FETCH_CHECK_INTERVAL_IN_MS_MOBILE : FETCH_CHECK_INTERVAL_IN_MS;
