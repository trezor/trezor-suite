import {
    compareConfigSequence,
    isConfigFetchDue,
    verifyConfigJws,
} from '@suite-common/message-system-core';
import { isNative } from '@trezor/env-utils';
import { type WithServices, createThunk } from '@trezor/redux-utils';

import { type MessageSystemConfig, type MessageSystemConfigDep } from './createMessageSystemConfig';
import { ACTION_PREFIX, messageSystemActions } from './messageSystemActions';
import {
    selectMessageSystemConfigSource,
    selectMessageSystemCurrentSequence,
    selectMessageSystemTimestamp,
} from './messageSystemSelectors';
import { type MessageSystemRootState } from './messageSystemTypes';
import { jws as configJwsLocal } from '../files/config.v1';

const getConfigJws = async (forceLocalJws: boolean, source: MessageSystemConfig) => {
    if (forceLocalJws) {
        return {
            configJws: configJwsLocal,
            isRemote: false,
        };
    }

    try {
        const configJws = await source.fetchRemoteJws();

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

type FetchConfigThunkDeps = WithServices<MessageSystemConfigDep>;

export const fetchConfigThunk = createThunk<
    void,
    void,
    { state: FetchConfigThunkState; extra: FetchConfigThunkDeps }
>(`${ACTION_PREFIX}/fetchConfig`, async (_, { dispatch, getState, extra }) => {
    const timestamp = selectMessageSystemTimestamp(getState());
    const currentSequence = selectMessageSystemCurrentSequence(getState());
    const configSource = selectMessageSystemConfigSource(getState());
    const useLocalConfig = configSource === 'local';

    if (
        isConfigFetchDue({
            isLocalConfig: useLocalConfig,
            lastFetchTimestamp: timestamp,
            isMobile: isNative(),
        })
    ) {
        try {
            const { configJws, isRemote } = await getConfigJws(
                useLocalConfig,
                extra.services.messageSystemConfig,
            );

            const config = verifyConfigJws(configJws);

            const timestampNew = isRemote ? Date.now() : 0;
            const sequenceComparison = compareConfigSequence(currentSequence, config.sequence);

            if (sequenceComparison === 'newer' || useLocalConfig) {
                dispatch(
                    messageSystemActions.fetchSuccessUpdate({
                        config,
                        timestamp: timestampNew,
                    }),
                );
            } else if (sequenceComparison === 'same') {
                dispatch(messageSystemActions.fetchSuccess({ timestamp: timestampNew }));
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
});

type InitMessageSystemThunkState = FetchConfigThunkState;

export type InitMessageSystemThunkDeps = FetchConfigThunkDeps;

export const initMessageSystemThunk = createThunk<
    void,
    void,
    { state: InitMessageSystemThunkState; extra: InitMessageSystemThunkDeps }
>(`${ACTION_PREFIX}/init`, async (_, { dispatch, extra }) => {
    const run = async () => {
        await dispatch(fetchConfigThunk()).unwrap();
    };

    await extra.services.messageSystemConfig.restartPolling(run);
});
