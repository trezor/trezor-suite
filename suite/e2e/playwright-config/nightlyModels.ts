import { Model } from '@trezor/trezor-user-env-link';

/** Shared by the nightly and its untraced perf pass, so every traced model also gets a baseline. */
export const nightlyDesktopModels = [Model.T3W1, Model.T3T1, Model.T3B1, Model.T2T1, Model.T1B1];
