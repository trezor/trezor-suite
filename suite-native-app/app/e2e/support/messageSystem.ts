import { VERSION } from '@suite-common/message-system';
// eslint-disable-next-line local-rules/no-package-deep-imports -- the config signing script is build-only, not part of the package entry point
import { DEV_PRIVATE_KEY, signConfigJws } from '@suite-common/message-system/scripts/signConfigJws';
import { type Action, type Experiments, type MessageSystem } from '@suite-common/suite-types';

type PrepareMessageSystemConfigJwsParams = {
    actions?: Action[];
    experiments?: Experiments[];
};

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

    return signConfigJws(JSON.stringify(config), DEV_PRIVATE_KEY);
};
