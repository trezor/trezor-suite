import { type RequestPopupCallDep } from '@suite-common/connect-popup';
import { type CommonServices } from '@suite-common/extra-dependencies';
import { type ReferAFriendDep } from '@suite-common/refer-a-friend';
import { type FiatRatesCoordinatorDep } from '@suite-common/wallet-core';
import { type NativeAnalyticsDep } from '@suite-native/analytics';
import { type GetMMKVStorageDep } from '@suite-native/storage';
import {
    type GetCoinControlPickerDep,
    type GetSignVerifyDep,
    type HasCoinControlDep,
} from '@trezor/network-module-suite-native-types';

export type NativeServices = CommonServices &
    GetCoinControlPickerDep &
    HasCoinControlDep &
    GetSignVerifyDep &
    NativeAnalyticsDep &
    GetMMKVStorageDep &
    ReferAFriendDep &
    FiatRatesCoordinatorDep &
    RequestPopupCallDep;
