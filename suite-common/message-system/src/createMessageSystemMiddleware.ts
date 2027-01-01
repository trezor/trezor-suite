import type { UnknownAction } from '@reduxjs/toolkit';

import type { MessageIntent, MessageSystemServiceDep } from '@suite-common/message-system-core';
import { type WithServices, createMiddleware } from '@trezor/redux-utils';

import { ACTION_PREFIX, messageSystemActions } from './messageSystemActions';
import { initMessageSystemThunk } from './messageSystemThunks';
import { type Options, getMessageContext } from './messageSystemUtils';

const getMessageIntent = (action: UnknownAction): MessageIntent | undefined => {
    if (!action.type.startsWith(ACTION_PREFIX)) return;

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

type CreateMessageSystemMiddlewareParams<State> = {
    affectsContext: (action: UnknownAction) => boolean;
    selectOptions: (state: State) => Options;
};

type SendIntentThunkDeps = WithServices<MessageSystemServiceDep>;

const sendIntentThunk =
    (intent: MessageIntent) =>
    (_dispatch: unknown, _getState: unknown, extra: SendIntentThunkDeps) =>
        extra.services.messageSystemService.send(intent);

type ProvideContextThunkDeps = WithServices<MessageSystemServiceDep>;

const provideContextThunk =
    (options: Options) =>
    (_dispatch: unknown, _getState: unknown, extra: ProvideContextThunkDeps) =>
        extra.services.messageSystemService.setContext(getMessageContext(options));

export const createMessageSystemMiddleware = <State>({
    affectsContext,
    selectOptions,
}: CreateMessageSystemMiddlewareParams<State>) =>
    createMiddleware((action, { next, dispatch, getState }) => {
        next(action);

        const intent = getMessageIntent(action);
        if (intent) dispatch(sendIntentThunk(intent));
        if (initMessageSystemThunk.pending.match(action) || affectsContext(action)) {
            dispatch(provideContextThunk(selectOptions(getState())));
        }

        return action;
    });
