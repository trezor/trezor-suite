import { Port, testCreateRun } from '@evolu/common';
import { createRelay, createRelayDeps } from '@evolu/nodejs';

import { testCreateSqliteDeps } from './testCreateRunWithEvoluDeps';

/** A real relay on a free local port, with its database in memory. */
export const testCreateRelay = async () => {
    const run = testCreateRun({ ...createRelayDeps(), ...testCreateSqliteDeps });
    const relay = await run.ok(
        createRelay({ port: Port.orThrow(0), isOwnerWithinQuota: () => true }),
    );

    return {
        url: `ws://localhost:${relay.port}`,
        [Symbol.asyncDispose]: async () => {
            await relay[Symbol.asyncDispose]();
            await run[Symbol.asyncDispose]();
        },
    };
};
