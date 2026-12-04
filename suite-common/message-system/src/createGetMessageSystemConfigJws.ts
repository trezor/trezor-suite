import { type GetMessageSystemConfigJws } from '@suite-common/suite-types';
import { isCodesignBuild } from '@trezor/env-utils';
import { scheduleAction } from '@trezor/utils';

import { CONFIG_URL_REMOTE, FETCH_TIMEOUT_IN_MS } from './messageSystemConstants';
import { jws as configJwsLocal } from '../files/config.v1';

export const createGetMessageSystemConfigJws = (): GetMessageSystemConfigJws => async params => {
    if (params.isLocal) {
        return {
            configJws: configJwsLocal,
            isRemote: false,
        };
    }

    const remoteConfigUrl = isCodesignBuild()
        ? CONFIG_URL_REMOTE.stable
        : CONFIG_URL_REMOTE.develop;

    try {
        const response = await scheduleAction(signal => fetch(remoteConfigUrl, { signal }), {
            timeout: FETCH_TIMEOUT_IN_MS,
        });

        if (!response.ok) {
            throw Error(response.statusText);
        }

        const configJws = await response.text();

        return {
            configJws,
            isRemote: true,
        };
    } catch (error) {
        console.warn(`Fetching of remote JWS config failed: ${error}`);

        return {
            configJws: configJwsLocal,
            isRemote: false,
        };
    }
};
