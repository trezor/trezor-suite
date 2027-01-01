import { createAction } from '@reduxjs/toolkit';

import { type ValidMessages } from '@suite-common/message-system-core';
import { type Action, type Category, type Experiments } from '@suite-common/suite-types';

import { type MessageSystemConfigSource, type MessageSystemState } from './messageSystemTypes';

export type ValidMessagesPayload = ValidMessages;

export type InclusionOverridePayload = {
    id: string;
    inclusion: number;
};

export const ACTION_PREFIX = '@message-system';

const updateValidMessages = createAction(
    `${ACTION_PREFIX}/updateValidMessages`,
    (payload: ValidMessagesPayload) => ({
        payload,
    }),
);

const dismissMessage = createAction(
    `${ACTION_PREFIX}/dismissMessage`,
    (payload: { id: string; category: Category }) => ({
        payload,
    }),
);

const setConfigSource = createAction(
    `${ACTION_PREFIX}/setConfigSource`,
    (payload: MessageSystemConfigSource) => ({
        payload,
    }),
);

const addMessage = createAction(`${ACTION_PREFIX}/addMessage`, (payload: Action) => ({ payload }));

const removeMessage = createAction(`${ACTION_PREFIX}/removeMessage`, (payload: string) => ({
    payload,
}));

const addExperiment = createAction(`${ACTION_PREFIX}/addExperiment`, (payload: Experiments) => ({
    payload,
}));

const removeExperiment = createAction(`${ACTION_PREFIX}/removeExperiment`, (payload: string) => ({
    payload,
}));

export const setExperimentInclusionOverride = createAction(
    `${ACTION_PREFIX}/setExperimentsInclusionOverride`,
    (payload: InclusionOverridePayload) => ({ payload }),
);

export const clearExperimentInclusionOverride = createAction(
    `${ACTION_PREFIX}/clearExperimentsInclusionOverride`,
    (payload: string) => ({ payload }),
);

export const messageSystemActions = {
    snapshot: createAction<MessageSystemState>(ACTION_PREFIX + '/snapshot'),
    updateValidMessages,
    dismissMessage,
    setConfigSource,
    addMessage,
    removeMessage,
    addExperiment,
    removeExperiment,
    setExperimentInclusionOverride,
    clearExperimentInclusionOverride,
};
