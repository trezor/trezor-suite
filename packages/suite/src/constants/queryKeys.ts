import { type ScopedQueryKeyRegistries } from '@suite-common/react-query';

import * as registries from './queryKeyRegistries';

// The app's single entry point for every query key. Feature packages use their own registry
// instead, since this module imports them.
export const queryKeys: ScopedQueryKeyRegistries<typeof registries> = registries;
