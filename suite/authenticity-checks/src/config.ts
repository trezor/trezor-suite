import type { RouterApp } from '@suite/router-config';

/**
 * If any of the authenticity checks fails, the device is treated as compromised – the UX is blocked with a modal
 * overlaying the whole app and preventing any action. But the checks can be influenced by settings (turning them off),
 * or by installing the official firmware (thus clearing the device).
 * Those router apps are therefore always available (not blocked by the overlay), to prevent a deadlock.
 */
export const SHOULD_ROUTER_APP_SKIP_AUTHENTICITY_CHECKS: Record<RouterApp, boolean> = {
    settings: true,
    firmware: true,
    'firmware-type': true,
    'firmware-custom': true,

    dashboard: false,
    'refer-a-friend': false,
    earn: false,
    'earn-yield': false,
    'earn-staking': false,
    'apps-embedding': false,
    'button-prototype': false,
    version: false,
    'bridge-requested': false,
    bridge: false,
    'bridge-deprecated': false,
    'connect-popup': false,
    udev: false,
    'switch-device': false,
    onboarding: false,
    'password-manager': false,
    recovery: false,
    backup: false,
    'create-multi-share-backup': false,
    'create-wallet-backup': false,
    wallet: false,
    notifications: false,
    unknown: false,
};

/**
 * The interactive device checks flow should not be displayed in the settings or firmware installation routes,
 * same as SHOULD_ROUTER_APP_SKIP_AUTHENTICITY_CHECKS. But this flow is also disabled during onboarding, because
 * it is actually the starting point for onboarding, so it would conflict with an existing onboarding.
 */
export const SHOULD_ROUTER_APP_SKIP_INTERACTIVE_DEVICE_CHECKS: Record<RouterApp, boolean> = {
    ...SHOULD_ROUTER_APP_SKIP_AUTHENTICITY_CHECKS,
    onboarding: true,
};
