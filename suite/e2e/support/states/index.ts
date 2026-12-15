import { dogeRemembered } from './dogeRemembered';
import { freshOnboarded } from './freshOnboarded';
import { regtestFunded } from './regtestFunded';
import { rememberedEvmWallet } from './rememberedEvmWallet';
import { syntheticManyAccounts } from './syntheticManyAccounts';
import { twoWalletsHidden } from './twoWalletsHidden';

export type { SuiteState, SuiteStateAccount, SuiteStateBackend } from './suiteState';

export const suiteStates = [
    rememberedEvmWallet,
    twoWalletsHidden,
    regtestFunded,
    dogeRemembered,
    freshOnboarded,
    syntheticManyAccounts,
];

export {
    dogeRemembered,
    freshOnboarded,
    regtestFunded,
    rememberedEvmWallet,
    syntheticManyAccounts,
    twoWalletsHidden,
};
