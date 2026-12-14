import type { FunctionComponent } from 'react';

import type { SuiteCommonNetworkModule } from '@trezor/network-module-suite-common-types';
import type { NetworkSymbol } from '@trezor/network-module-types';

import type { AssetActivation } from './AssetActivation';
import type { SignVerify } from './SignVerify';

/** @serviceContract */
export type SuiteNetworkModule<
    TSuiteCommonNetworkModule extends SuiteCommonNetworkModule = SuiteCommonNetworkModule,
> = {
    getSupportedNetworks: () => readonly NetworkSymbol[];
    getCommon: () => TSuiteCommonNetworkModule;
    Host: FunctionComponent | null;
    signVerify: SignVerify | null;
    assetActivation: AssetActivation | null;
};
