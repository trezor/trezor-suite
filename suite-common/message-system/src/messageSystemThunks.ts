import { type GetMessageSystemConfigJwsDep, type MessageSystem } from '@suite-common/suite-types';
import { PollingController, decodeJws, verifyJws } from '@suite-common/suite-utils';
import { isNative } from '@trezor/env-utils';
import { createThunk } from '@trezor/redux-utils';

import { ACTION_PREFIX, messageSystemActions } from './messageSystemActions';
import {
    FETCH_CHECK_INTERVAL_IN_MS,
    FETCH_CHECK_INTERVAL_IN_MS_MOBILE,
    FETCH_INTERVAL_IN_MS,
    FETCH_INTERVAL_IN_MS_MOBILE,
    JWS_SIGN_ALGORITHM,
    VERSION,
} from './messageSystemConstants';
import {
    selectMessageSystemConfigSource,
    selectMessageSystemCurrentSequence,
    selectMessageSystemTimestamp,
} from './messageSystemSelectors';
import { type MessageSystemRootState } from './messageSystemTypes';

const messageSystemPolling = new PollingController();

const shouldFetchConfig = (isLocal: boolean, lastTimestamp: number) => {
    if (isLocal) return true;

    const now = Date.now();
    const interval = isNative() ? FETCH_INTERVAL_IN_MS_MOBILE : FETCH_INTERVAL_IN_MS;

    return now >= lastTimestamp + interval;
};

type FetchConfigThunkState = MessageSystemRootState;

export type FetchConfigThunkDeps = { services: GetMessageSystemConfigJwsDep };

export const fetchConfigThunk = createThunk<
    void,
    void,
    { state: FetchConfigThunkState; extra: FetchConfigThunkDeps }
>(`${ACTION_PREFIX}/fetchConfig`, async (_, { dispatch, getState, extra }) => {
    const timestamp = selectMessageSystemTimestamp(getState());
    const currentSequence = selectMessageSystemCurrentSequence(getState());
    const configSource = selectMessageSystemConfigSource(getState());
    const useLocalConfig = configSource === 'local';

    if (shouldFetchConfig(useLocalConfig, timestamp)) {
        try {
            const { configJws, isRemote } = await extra.services.getMessageSystemConfigJws({
                isLocal: useLocalConfig,
            });

            const decodedJws = decodeJws(configJws);

            if (!decodedJws) {
                throw Error('Decoding of config failed');
            }

            const algorithmInHeader = decodedJws?.header.alg;
            if (algorithmInHeader !== JWS_SIGN_ALGORITHM) {
                throw Error(`Wrong algorithm in JWS config header: ${algorithmInHeader}`);
            }

            const isAuthenticityValid = verifyJws(configJws, JWS_SIGN_ALGORITHM);

            if (!isAuthenticityValid) {
                throw Error('Config authenticity is invalid');
            }

            const config: MessageSystem = JSON.parse(decodedJws.payload);

            if (VERSION !== config.version) {
                throw Error('Config version is not supported');
            }

            const timestampNew = isRemote ? Date.now() : 0;

            if (currentSequence < config.sequence || useLocalConfig) {
                dispatch(
                    messageSystemActions.fetchSuccessUpdate({
                        config,
                        timestamp: timestampNew,
                    }),
                );
            } else if (currentSequence === config.sequence) {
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
>(`${ACTION_PREFIX}/init`, async (_, { dispatch }) => {
    const run = async () => {
        await dispatch(fetchConfigThunk()).unwrap();
    };
    const interval = isNative() ? FETCH_CHECK_INTERVAL_IN_MS_MOBILE : FETCH_CHECK_INTERVAL_IN_MS;

    await messageSystemPolling.restart(run, interval);
});
