import { String, createType, err, ok } from '@evolu/common';

/** The picked derivation path, narrowed to the network's path type; nothing picked fails it. */
export const createPath = <TPath extends string>(isPath: (value: string) => value is TPath) =>
    createType(
        'Path',
        String,
        value => (isPath(value) ? ok(value) : err({ type: 'Path' as const, value })),
        () => 'No derivation path is picked.',
    );
