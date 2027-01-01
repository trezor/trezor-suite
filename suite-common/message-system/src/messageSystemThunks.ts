import type { UnknownAction } from '@reduxjs/toolkit';

import { type AnalyticsRootState, selectAnalyticsInstanceId } from '@suite-common/analytics-redux';
import {
    type MessageClient,
    type MessageIntent,
    getDeviceFacts,
    getExperimentInclusions,
    getMessageSeed,
} from '@suite-common/message-system-core';
import { type WithServices, createThunk } from '@trezor/redux-utils';

import type { MessageSystemConfigDep } from './createMessageSystemConfig';
import { ACTION_PREFIX, messageSystemActions } from './messageSystemActions';
import { selectMessageSystem } from './messageSystemSelectors';
import { ExperimentId } from './messageSystemTypes';
import type { MessageSystemRootState } from './messageSystemTypes';
import type { Options } from './messageSystemUtils';

type InitMessageSystemThunkState = MessageSystemRootState;

export type InitMessageSystemThunkDeps = WithServices<MessageSystemConfigDep>;

export const initMessageSystemThunk = createThunk<
    void,
    void,
    { state: InitMessageSystemThunkState; extra: InitMessageSystemThunkDeps }
>(ACTION_PREFIX + '/init', async (_, { dispatch, getState, extra }) => {
    const seed = getMessageSeed(selectMessageSystem(getState()));
    await extra.services.messageSystemConfig.connect(seed, state => {
        dispatch(messageSystemActions.snapshot(state));
        dispatch(messageSystemActions.updateValidMessages(state.validMessages));
    });
});

type WithClientThunkState = AnalyticsRootState & MessageSystemRootState;

type WithClientThunkDeps = WithServices<MessageSystemConfigDep>;

const withClientThunk =
    (run: (client: MessageClient, state: WithClientThunkState) => void) =>
    (_dispatch: unknown, getState: () => WithClientThunkState, extra: WithClientThunkDeps) =>
        run(extra.services.messageSystemConfig, getState());

export const provideMessageContext = (options: Options, additionalExperimentId?: string) =>
    withClientThunk((client, state) =>
        client.context({
            inclusions: getExperimentInclusions(selectAnalyticsInstanceId(state), [
                ...new Set([
                    ...Object.values(ExperimentId),
                    ...(additionalExperimentId ? [additionalExperimentId] : []),
                    ...Object.keys(selectMessageSystem(state).manuallyAddedExperimentIds ?? {}),
                ]),
            ]),
            device: getDeviceFacts(options.device),
            transports: options.transports?.map(({ type, version }) => ({ type, version })),
            settings: options.settings,
            countryCode: options.countryCode,
        }),
    );

export const getMessageIntent = (action: UnknownAction): MessageIntent | undefined => {
    if (messageSystemActions.dismissMessage.match(action))
        return { kind: 'dismissMessage', payload: action.payload };
    if (messageSystemActions.setConfigSource.match(action))
        return { kind: 'setConfigSource', payload: action.payload };
    if (messageSystemActions.addMessage.match(action))
        return { kind: 'addMessage', payload: action.payload };
    if (messageSystemActions.removeMessage.match(action))
        return { kind: 'removeMessage', payload: action.payload };
    if (messageSystemActions.addExperiment.match(action))
        return { kind: 'addExperiment', payload: action.payload };
    if (messageSystemActions.removeExperiment.match(action))
        return { kind: 'removeExperiment', payload: action.payload };
    if (messageSystemActions.setExperimentInclusionOverride.match(action))
        return { kind: 'setExperimentInclusionOverride', payload: action.payload };
    if (messageSystemActions.clearExperimentInclusionOverride.match(action))
        return { kind: 'clearExperimentInclusionOverride', payload: action.payload };
};
export const forwardMessageIntent = (intent: MessageIntent) =>
    withClientThunk(client => client.intent(intent));
