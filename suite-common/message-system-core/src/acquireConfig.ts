import { scheduleAction } from '@trezor/utils';

import { CONFIG_URL_REMOTE, FETCH_TIMEOUT_IN_MS } from './constants';

export const getRemoteConfigUrl = (isCodesignBuild: boolean) =>
    isCodesignBuild ? CONFIG_URL_REMOTE.stable : CONFIG_URL_REMOTE.develop;

/**
 * Downloads a JWS config. The caller is responsible for making the request go through the Tor
 * proxy where that applies, because this is a plain `fetch` call.
 */
export const fetchRemoteConfigJws = (url: string) =>
    scheduleAction(
        async signal => {
            const response = await fetch(url, { signal });

            if (!response.ok) {
                throw Error(response.statusText);
            }

            return response.text();
        },
        { timeout: FETCH_TIMEOUT_IN_MS },
    );

export type ConfigSequenceComparison = 'newer' | 'same' | 'older';

/** The caller decides whether to allow an older config for an explicit local override. */
export const compareConfigSequence = (
    currentSequence: number,
    acquiredSequence: number,
): ConfigSequenceComparison => {
    if (currentSequence < acquiredSequence) {
        return 'newer';
    }

    if (currentSequence === acquiredSequence) {
        return 'same';
    }

    return 'older';
};
