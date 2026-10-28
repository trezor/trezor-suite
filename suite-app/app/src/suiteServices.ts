import { type DesktopAnalyticsDep } from '@suite/analytics';
import { type BluetoothDep } from '@suite/bluetooth';
import { type DesktopApiDep } from '@suite/desktop-app-api';
import { type MetadataMigrationDep } from '@suite/metadata-migration';
import { type SuiteRouterHistoryDep } from '@suite/router';
import { type ReduxLoggerControlDep } from '@suite/settings';
import {
    type GetTransactionStoreServiceDep,
    type StartTransactionStoreFeedDep,
} from '@suite/transaction-store';
import { type TransportsDep } from '@suite-common/connect-init';
import { type RequestPopupCallDep } from '@suite-common/connect-popup';
import { type CommonServices } from '@suite-common/extra-dependencies';
import { type ReferAFriendDep } from '@suite-common/refer-a-friend';
import { type TransactionRetrieverDep } from '@suite-common/wallet-core';
import { type GetSignVerifyDep } from '@trezor/network-module-suite-types';
import { type DbDep } from '@trezor/suite';

export type SuiteServices = CommonServices &
    DbDep &
    DesktopApiDep &
    DesktopAnalyticsDep &
    MetadataMigrationDep &
    SuiteRouterHistoryDep &
    TransportsDep &
    BluetoothDep &
    ReferAFriendDep &
    TransactionRetrieverDep &
    ReduxLoggerControlDep &
    GetSignVerifyDep &
    RequestPopupCallDep &
    GetTransactionStoreServiceDep &
    StartTransactionStoreFeedDep;
