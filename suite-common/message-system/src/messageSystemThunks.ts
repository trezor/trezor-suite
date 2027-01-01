import {
    compareConfigSequence,
    fetchRemoteConfigJws,
    getConfigCheckInterval,
    getRemoteConfigUrl,
    isConfigFetchDue,
} from '@suite-common/message-system-core';
import { PollingController } from '@suite-common/suite-utils';
import { isCodesignBuild, isNative } from '@trezor/env-utils';
import { createThunk } from '@trezor/redux-utils';

import { ACTION_PREFIX, messageSystemActions } from './messageSystemActions';
import {
    selectMessageSystemConfigSource,
    selectMessageSystemCurrentSequence,
    selectMessageSystemSignedConfig,
    selectMessageSystemTimestamp,
} from './messageSystemSelectors';
import { type MessageSystemRootState } from './messageSystemTypes';
import { verifyConfigJws } from './verifyConfigJws';
import { jws as configJwsLocal } from '../files/config.v1';

const messageSystemPolling = new PollingController();

const getConfigJws = async (forceLocalJws: boolean) => {
    if (forceLocalJws) {
        return {
            configJws: configJwsLocal,
            isRemote: false,
        };
    }

    const remoteConfigUrl = getRemoteConfigUrl(isCodesignBuild());

    try {
        const configJws = await fetchRemoteConfigJws(remoteConfigUrl);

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

type FetchConfigThunkState = MessageSystemRootState;

export const fetchConfigThunk = createThunk<void, void, { state: FetchConfigThunkState }>(
    `${ACTION_PREFIX}/fetchConfig`,
    async (_, { dispatch, getState }) => {
        const timestamp = selectMessageSystemTimestamp(getState());
        const currentSequence = selectMessageSystemCurrentSequence(getState());
        const configSource = selectMessageSystemConfigSource(getState());
        const useLocalConfig = configSource === 'local';

        if (
            isConfigFetchDue({
                now: Date.now(),
                isLocalConfig: useLocalConfig,
                lastFetchTimestamp: timestamp,
                isMobile: isNative(),
            })
        ) {
            try {
                const { configJws, isRemote } = await getConfigJws(useLocalConfig);

                if (
                    configSource !== selectMessageSystemConfigSource(getState()) ||
                    currentSequence !== selectMessageSystemCurrentSequence(getState())
                )
                    return;

                const config = verifyConfigJws(configJws);

                const timestampNew = isRemote ? Date.now() : 0;
                const sequenceComparison = compareConfigSequence(currentSequence, config.sequence);

                if (sequenceComparison === 'newer' || useLocalConfig) {
                    dispatch(
                        messageSystemActions.fetchSuccessUpdate({
                            config,
                            signedConfig: configJws,
                            timestamp: timestampNew,
                        }),
                    );
                } else if (sequenceComparison === 'same') {
                    const signedConfig =
                        selectMessageSystemSignedConfig(getState()) === configJws
                            ? undefined
                            : configJws;
                    dispatch(
                        messageSystemActions.fetchSuccess({
                            timestamp: timestampNew,
                            signedConfig,
                        }),
                    );
                } else {
                    throw Error(
                        `Sequence of config (${config.sequence}) is older than the current one (${currentSequence}).`,
                    );
                }
            } catch (error) {
                console.error(error);
                await dispatch(messageSystemActions.fetchError());
            }
        }
    },
);

type InitMessageSystemThunkState = FetchConfigThunkState;

export const initMessageSystemThunk = createThunk<
    void,
    void,
    { state: InitMessageSystemThunkState }
>(`${ACTION_PREFIX}/init`, async (_, { dispatch }) => {
    const run = async () => {
        await dispatch(fetchConfigThunk()).unwrap();
    };

    await messageSystemPolling.restart(run, getConfigCheckInterval(isNative()));
});
