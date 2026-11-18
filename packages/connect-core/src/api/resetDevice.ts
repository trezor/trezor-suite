// origin: https://github.com/trezor/connect/blob/develop/src/js/core/methods/ResetDevice.js
import { UI_EVENTS, createUiEventMessage } from '@trezor/connect-common';
import { ERRORS } from '@trezor/connect-common/src/constants';
import { TransportError } from '@trezor/connect-common/src/constants/errors';
import { ResetDevice as ResetDeviceSchema } from '@trezor/connect-common/src/types/api/management/resetDevice';
import type { MessagesSchema as PROTO } from '@trezor/protobuf';
import { Assert } from '@trezor/schema-utils';
import { getRandomInt } from '@trezor/utils';

import { generateEntropy, verifyEntropy } from '../api/firmware/verifyEntropy';
import type { MethodContext, MethodMessage } from '../core/AbstractMethod';
import { AbstractMethod } from '../core/AbstractMethod';
import { ENTROPY_CHECK_XPUB_PATHS } from '../data/config';
import { validatePath } from '../utils/pathUtils';
import { calculateXPubHashes } from './firmware/calculateXPubHash';

type XPubsPerBip43Path = Record<string, string>; // used only internally, not exported

export default class ResetDevice extends AbstractMethod<'resetDevice', PROTO.ResetDevice> {
    private readonly isEntropyCheckSingleIteration: boolean;

    constructor(message: MethodMessage<'resetDevice'>) {
        const { payload } = message;
        // validate bundle type
        Assert(ResetDeviceSchema, payload);

        const params = {
            strength: payload.strength || 256,
            passphrase_protection: payload.passphrase_protection,
            pin_protection: payload.pin_protection,
            language: payload.language,
            label: payload.label,
            u2f_counter: payload.u2f_counter || Math.floor(Date.now() / 1000),
            skip_backup: payload.skip_backup,
            no_backup: payload.no_backup,
            backup_type: payload.backup_type,
            backup_method: payload.backup_method,
            entropy_check: payload.entropy_check,
        };

        super(message, params);
        this.isEntropyCheckSingleIteration = payload.entropyCheckSingleIteration === true;
        this.allowDeviceMode = [UI_EVENTS.DEVICE_NOT_INITIALIZED, UI_EVENTS.DEVICE_SEEDLESS];
        this.useDeviceState = false;
        this.skipFinalReload = false;
    }
    // https://github.com/trezor/trezor-firmware/blob/57868ad48f4c462bb1f4fa57572067e89a039a60/docs/common/message-workflows.md#simple-resetdevice-workflow
    private async resetDeviceWorkflow() {
        const cmd = this.getDevice().getCommands();
        const entropy = generateEntropy(32).toString('hex');

        // ResetDevice > EntropyRequest > EntropyAck > Success (old fw)
        await cmd.typedCall('ResetDevice', 'EntropyRequest', this.params);
        await cmd.typedCall('EntropyAck', 'Success', { entropy });
    }

    // https://github.com/trezor/trezor-firmware/blob/57868ad48f4c462bb1f4fa57572067e89a039a60/docs/common/message-workflows.md#entropy-check-workflow
    private async entropyCheckWorkflow(sendCoreMessage: MethodContext['sendCoreMessage']) {
        const cmd = this.getDevice().getCommands();
        const parsedPaths = ENTROPY_CHECK_XPUB_PATHS.map(path => ({
            path,
            address_n: validatePath(path),
        }));

        // error.message should be one of ERRORS_WITHOUT_DEVICE_INTERACTION, otherwise it could be a fake device's attempt to bypass the entropy check.
        const handleErr = (error: any) => {
            throw error instanceof TransportError
                ? error
                : ERRORS.TypedError('Failure_EntropyCheck', error.message);
        };

        // Get xpubs at the given BIP43 derivation paths, all in the format of legacy Bitcoin P2PKH `xpub`
        // regardless of path, so that every network, including Ethereum, is handled the same way.
        const getXPubs = async () => {
            const xpubs: XPubsPerBip43Path = {};
            for (const { path, address_n } of parsedPaths) {
                const pubKey = await cmd.getPublicKey({ address_n }).catch(handleErr);
                xpubs[path] = pubKey.xpub;
            }

            return xpubs;
        };

        // steps: 1 - 4
        // ResetDevice > EntropyRequest > EntropyAck > EntropyCheckReady (new fw)
        // note: these calls are intentionally excluded from the catch error handling because it is not in the 'critical' phase yet
        let entropy = generateEntropy(32).toString('hex');
        let commitment = await cmd
            .typedCall('ResetDevice', 'EntropyRequest', this.params)
            .then(response => response.message.entropy_commitment);

        await cmd.typedCall('EntropyAck', 'EntropyCheckReady', { entropy });

        const tries = this.isEntropyCheckSingleIteration ? 1 : getRandomInt(1, 5);
        for (let i = 0; i < tries; i++) {
            // steps: 5 - 6
            // GetPublicKey > PublicKey > EntropyCheckContinue > EntropyRequest > EntropyAck > EntropyCheckReady

            const xpubs = await getXPubs();

            const { prev_entropy, entropy_commitment } = await cmd
                .typedCall('EntropyCheckContinue', 'EntropyRequest', {})
                .then(response => response.message)
                .catch(handleErr);

            const res = await verifyEntropy({
                type: this.params.backup_type,
                strength: this.params.strength,
                commitment,
                hostEntropy: entropy,
                trezorEntropy: prev_entropy,
                xpubs,
            });

            if (res.error) {
                await this.getDevice().getCurrentSession().cancelCall();
                throw ERRORS.TypedError('Failure_EntropyCheck', res.error);
            }

            entropy = generateEntropy(32).toString('hex');
            commitment = entropy_commitment;

            await cmd.typedCall('EntropyAck', 'EntropyCheckReady', { entropy }).catch(handleErr);
        }
        // The final seed is never revealed; its xpubs are trusted because all previous rounds passed
        // and the device couldn't know which round is the last one.
        const finalXPubs = await getXPubs();

        // DEBUG CODE
        const windowOrGlobal: any = typeof window !== 'undefined' ? window : global;
        if (windowOrGlobal.entropyCheck === 'fail') {
            throw ERRORS.TypedError('Failure_EntropyCheck', 'this is SIMULATED ERROR');
        }

        // Report the hashes before step 7, so that they reach Suite even if the call fails afterwards.
        sendCoreMessage(
            createUiEventMessage(UI_EVENTS.WALLET_CREATION_ENTROPY_CHECK, {
                device: this.getDevice().toMessageObject(),
                xpubHashes: calculateXPubHashes(finalXPubs),
            }),
        );

        // step 7 EntropyCheckContinue > Success
        // wallet backup flow may follow after successful entropy check, so don't consider errors thrown there as entropy check failure
        await cmd.typedCall('EntropyCheckContinue', 'Success', { finish: true });
    }

    async run({ sendCoreMessage }: MethodContext) {
        const isEntropyCheckUnavailable = this.getDevice().unavailableCapabilities['entropyCheck'];

        // Entropy check is enabled by default.
        // If explictly requested, it is forced → throw before creating wallet if the device doesn't support it.
        // Only when Entropy check is NOT requested, it may be silently skipped for an unsupporting device.
        if (this.params.entropy_check && isEntropyCheckUnavailable) {
            throw ERRORS.TypedError(
                'Device_MissingCapability',
                'Entropy check is not supported by the device firmware',
            );
        }

        this.params.entropy_check =
            this.params.entropy_check !== false && !isEntropyCheckUnavailable;

        if (this.params.entropy_check) {
            await this.entropyCheckWorkflow(sendCoreMessage);

            return { message: 'Success' };
        }

        await this.resetDeviceWorkflow();

        return { message: 'Success' };
    }
}
