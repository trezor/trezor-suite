import type { ForbiddenDepsConfig } from '@trezor/requirements';

export const forbiddenDepsConfig: ForbiddenDepsConfig = {
    'allowed-only-in': {
        packages: ['@suite-app/networks', '@suite-native-app/networks'],
        reason: 'Only platform network composition roots assemble the common network module API.',
    },
};
