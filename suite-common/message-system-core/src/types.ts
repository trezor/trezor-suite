import type { CountryCode } from '@suite-common/geolocation';
import type {
    Action,
    Category,
    Experiments,
    ExperimentsItem,
    MessageSystem,
} from '@suite-common/suite-types';
import type { TransportInfo } from '@trezor/connect';
import type { Environment } from '@trezor/env-utils';
import type { NetworkSymbol } from '@trezor/network-module-types';

import type { DeviceFacts } from './evaluateConditions';

export type MessageSystemSettings = {
    tor: boolean;
    enabledNetworks: NetworkSymbol[];
};

/**
 * Facts about the running build and operating system that message system conditions can target.
 * They are passed in rather than read from the ambient environment, because the Electron main
 * process has no `window` to read the OS and browser facts from.
 */
export type MessageSystemPlatform = {
    suiteEnvironment: Environment;
    suiteVersion: string;
    commitHash: string | undefined;
    osName: string;
    osVersion: string | undefined;
    browserName: string;
    browserVersion: string;
};

export type ConditionEvaluationParams = {
    getPlatform: () => MessageSystemPlatform;
    settings: MessageSystemSettings;
    transports?: Pick<TransportInfo, 'type' | 'version'>[];
    device?: DeviceFacts;
    now: number;
    hasContext: boolean;
    countryCode: CountryCode | null;
};

export type ValidMessages = {
    [key in Category]: string[];
};
export type MessageState = { [key in Category]: boolean };

export type MessageSystemConfigSource = 'remote' | 'local';

export type MessageSystemState = {
    signedConfig?: string;
    pendingAdditions?: { manualMessages: Action[]; manualExperiments: Experiments[] };
    config: MessageSystem | null;
    currentSequence: number;
    timestamp: number;
    validMessages: ValidMessages;
    activeMessageIds?: ValidMessages;
    inclusions?: Record<string, number>;
    assignments?: Record<string, ExperimentsItem['groups'][number]>;
    telemetryVariants?: Array<{ id: string; variant: string }>;
    dismissedMessages: {
        [key: string]: MessageState;
    };
    validExperiments: string[];
    configSource: MessageSystemConfigSource;
    manuallyAddedMessageIds: Record<string, true>;
    manuallyAddedExperimentIds: Record<string, true>;
    experimentInclusionOverrides?: Record<string, number>;
};

export type MessageContext = Omit<
    ConditionEvaluationParams,
    'getPlatform' | 'now' | 'hasContext'
> & { inclusions?: Record<string, number> };

export type MessageIntent =
    | { kind: 'dismissMessage'; payload: { id: string; category: Category } }
    | { kind: 'setConfigSource'; payload: MessageSystemConfigSource }
    | { kind: 'addMessage'; payload: Action }
    | { kind: 'removeMessage'; payload: string }
    | { kind: 'addExperiment'; payload: Experiments }
    | { kind: 'removeExperiment'; payload: string }
    | { kind: 'setExperimentInclusionOverride'; payload: { id: string; inclusion: number } }
    | { kind: 'clearExperimentInclusionOverride'; payload: string };

export type MessageSeed = Partial<
    Pick<
        MessageSystemState,
        'currentSequence' | 'signedConfig' | 'configSource' | 'dismissedMessages'
    >
> & {
    manualMessages?: Action[];
    manualExperiments?: Experiments[];
};

/** @serviceContract */
export type MessageClient = {
    connect: (seed: MessageSeed, receive: (state: MessageSystemState) => void) => Promise<void>;
    context: (context: MessageContext) => void;
    intent: (intent: MessageIntent) => void;
};
