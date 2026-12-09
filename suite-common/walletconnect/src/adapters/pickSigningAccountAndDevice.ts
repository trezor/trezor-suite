import { PORTFOLIO_TRACKER_DEVICE_ID } from '@suite-common/device';
import { type TrezorDevice } from '@suite-common/suite-types';
import { type Account } from '@suite-common/wallet-types';

/**
 * Picks the account to sign a request with, among every account with the address the request
 * names, and the device which signs for it, so that the popup call does not run on whichever device
 * is selected. The same address can be in accounts of several devices: a copy imported into the
 * portfolio tracker, which cannot sign, or a device with the same seed, e.g. a backup, which signs
 * the same. A connected one is preferred, the selected one first, because parts of the popup, such
 * as the transaction review, show the selected device.
 */
export const pickSigningAccountAndDevice = (
    devices: TrezorDevice[],
    candidateAccounts: Account[],
    selectedDevice: TrezorDevice | undefined,
) => {
    const candidates = candidateAccounts.flatMap(account => {
        const device = devices.find(
            ({ id, state }) =>
                id !== PORTFOLIO_TRACKER_DEVICE_ID &&
                state?.staticSessionId === account.deviceState,
        );

        return device ? [{ account, device }] : [];
    });
    const connectedCandidates = candidates.filter(({ device }) => device.connected);

    return (
        connectedCandidates.find(
            ({ account }) => account.deviceState === selectedDevice?.state?.staticSessionId,
        ) ??
        connectedCandidates[0] ??
        candidates[0]
    );
};
