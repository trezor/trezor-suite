import type { applyFlags } from './applyFlags';
import type { applySettings } from './applySettings';
import type { authenticateDevice } from './authenticateDevice';
import type { backupDevice } from './backupDevice';
import type { bleUnpair } from './bleUnpair';
import type { changeLanguage } from './changeLanguage';
import type { changePin } from './changePin';
import type { changeWipeCode } from './changeWipeCode';
import type { getFirmwareHash } from './getFirmwareHash';
import type { getNonce } from './getNonce';
import type { getSettings } from './getSettings';
import type { loadDevice } from './loadDevice';
import type { pingDevice } from './pingDevice';
import type { recoveryDevice } from './recoveryDevice';
import type { resetDevice } from './resetDevice';
import type { setBrightness } from './setBrightness';
import type { setBusy } from './setBusy';
import type { telemetryGet } from './telemetryGet';
import type { thpGetCredentials } from './thpGetCredentials';
import type { thpRemoveCredentials } from './thpRemoveCredentials';
import type { wipeDevice } from './wipeDevice';
import type { describeTransaction } from '../bitcoin/describeTransaction';
import type { ethereumComposeTransaction } from '../ethereum/ethereumComposeTransaction';
import type { ethereumDescribeTransaction } from '../ethereum/ethereumDescribeTransaction';
import type { TrezorConnectEvolu } from '../evolu';
import type { solanaDescribeTransaction } from '../solana/solanaDescribeTransaction';

// Device configuration, firmware, security, and hardware control
type TrezorConnectManagementBase = {
    getFirmwareHash: typeof getFirmwareHash;
    resetDevice: typeof resetDevice;
    loadDevice: typeof loadDevice;
    recoveryDevice: typeof recoveryDevice;
    wipeDevice: typeof wipeDevice;
    backupDevice: typeof backupDevice;
    changePin: typeof changePin;
    changeWipeCode: typeof changeWipeCode;
    changeLanguage: typeof changeLanguage;
    applySettings: typeof applySettings;
    applyFlags: typeof applyFlags;
    authenticateDevice: typeof authenticateDevice;
    setBusy: typeof setBusy;
    setBrightness: typeof setBrightness;
    bleUnpair: typeof bleUnpair;
    thpGetCredentials: typeof thpGetCredentials;
    thpRemoveCredentials: typeof thpRemoveCredentials;
    telemetryGet: typeof telemetryGet;
    pingDevice: typeof pingDevice;
    getNonce: typeof getNonce;
    getSettings: typeof getSettings;
};

// Evolu identity operations export secret key material, and the transaction operations serve only
// Suite's own transactions, so they belong to the privileged tier and are folded in here to keep
// them out of the public API (`Omit<Callable, keyof Management>`).
export type TrezorConnectManagement = TrezorConnectManagementBase &
    TrezorConnectEvolu & {
        describeTransaction: typeof describeTransaction;
        solanaDescribeTransaction: typeof solanaDescribeTransaction;
        ethereumComposeTransaction: typeof ethereumComposeTransaction;
        ethereumDescribeTransaction: typeof ethereumDescribeTransaction;
    };
