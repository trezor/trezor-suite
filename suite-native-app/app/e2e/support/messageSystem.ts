import { VERSION } from '@suite-common/message-system';
import { signConfigJws } from '@suite-common/message-system/scripts/signConfigJws';
import { type Action, type Experiments, type MessageSystem } from '@suite-common/suite-types';

type PrepareMessageSystemConfigJwsParams = {
    actions?: Action[];
    experiments?: Experiments[];
};

/**
 * Signs a message-system config for the `messageSystemConfigJws` launch argument, which replaces
 * the empty local config of E2E builds.
 */
export const prepareMessageSystemConfigJws = ({
    actions = [],
    experiments = [],
}: PrepareMessageSystemConfigJwsParams) => {
    const config: MessageSystem = {
        version: VERSION,
        timestamp: new Date().toISOString(),
        sequence: 1,
        actions,
        experiments,
    };

    return signConfigJws(JSON.stringify(config));
};
