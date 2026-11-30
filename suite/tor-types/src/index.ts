import { type Observable } from '@trezor/dependency-injection';

export enum TorStatus {
    Enabled = 'Enabled',
    Disabled = 'Disabled',
    Disabling = 'Disabling',
    Enabling = 'Enabling',
    Error = 'Error',
    Slow = 'Slow',
}

export interface TorBootstrap {
    current: number;
    total: number;
    isSlow?: boolean;
}

/** @serviceContract */
export type TorBootstrapProgress = {
    state: Observable<TorBootstrap | null>;
    reset: () => void;
};

export type TorBootstrapProgressDep = {
    torBootstrapProgress: TorBootstrapProgress;
};

export const injectTorBootstrapProgress = (
    services: TorBootstrapProgressDep,
): TorBootstrapProgressDep => ({
    torBootstrapProgress: services.torBootstrapProgress,
});
