import type { Middleware, UnknownAction } from '@reduxjs/toolkit';

import type {
    MessageContext,
    MessageIntent,
    MessageSystemServiceDep,
} from '@suite-common/message-system-core';
import { type WithServices, createMiddleware } from '@trezor/redux-utils';
import { deepEqual } from '@trezor/utils';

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
    selectOptions: (state: State) => Options;
};

type SendIntentThunkDeps = WithServices<MessageSystemServiceDep>;

const sendIntentThunk =
    (intent: MessageIntent) =>
    (_dispatch: unknown, _getState: unknown, extra: SendIntentThunkDeps) =>
        extra.services.messageSystemService.send(intent);

type ProvideContextThunkDeps = WithServices<MessageSystemServiceDep>;

const provideContextThunk =
    (context: MessageContext) =>
    (_dispatch: unknown, _getState: unknown, extra: ProvideContextThunkDeps) =>
        extra.services.messageSystemService.setContext(context);

export const createMessageSystemMiddleware =
    <State>({ selectOptions }: CreateMessageSystemMiddlewareParams<State>): Middleware =>
    api => {
        let previous: Options | undefined;
        let context: MessageContext | undefined;

        return createMiddleware((action, { next, dispatch, getState }) => {
            next(action);

            const intent = getMessageIntent(action);
            if (intent) dispatch(sendIntentThunk(intent));
            const initializing = initMessageSystemThunk.pending.match(action);
            if (!initializing && !previous) return action;

            const options = selectOptions(getState());
            if (
                !initializing &&
                previous?.device === options.device &&
                previous?.transports === options.transports &&
                previous?.settings.enabledNetworks === options.settings.enabledNetworks &&
                previous.settings.tor === options.settings.tor &&
                previous.countryCode === options.countryCode
            )
                return action;
            previous = options;
            const updated = getMessageContext(options);
            if (initializing || !deepEqual(context, updated)) {
                context = updated;
                dispatch(provideContextThunk(updated));
            }

            return action;
        })(api);
    };
