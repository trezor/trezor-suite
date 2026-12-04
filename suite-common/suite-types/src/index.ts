import {
    type ActionCreatorWithPayload,
    type ActionCreatorWithoutPayload,
    type UnknownAction,
} from '@reduxjs/toolkit';

export * from './device';
export type * from './deviceAuthenticity';
export * from './firmware';
export * from './connectInit';
export type * from './guide';
export type * from './messageSystem';
export type * from './messageSystemConfig';
export type * from './modal';
export * from './reload';
export * from './staking';
export * from './walletBackupType';
export type * from './sign';
export type * from './thp';
export type * from './window';

export type SuiteCompatibleAction<TPayload> = (
    payload: TPayload,
) => UnknownAction | ActionCreatorWithPayload<TPayload> | ActionCreatorWithoutPayload;
