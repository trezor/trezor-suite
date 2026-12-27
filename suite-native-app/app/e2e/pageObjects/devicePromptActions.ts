import { TrezorUserEnvLink } from '@trezor/trezor-user-env-link';
import { scheduleAction } from '@trezor/utils';

import { waitForVisible } from '../support/utils';

class DevicePromptActions {
    async confirmPrompt(prompt: string) {
        await scheduleAction(
            async () => {
                const screen = await TrezorUserEnvLink.getScreenContent();
                const body = String(screen?.body ?? '').replace(/\s+/g, ' ');
                if (!body.includes(prompt)) {
                    throw new Error(`Expected the Trezor to display "${prompt}"`);
                }
            },
            { attempts: 40, gap: 500 },
        );

        // Never retry a press. It could confirm the next screen.
        await TrezorUserEnvLink.pressYes();
    }

    async allowConnectToTrezor() {
        await waitForVisible(by.id('@screen/ThpConfirmation'));
        await TrezorUserEnvLink.pressYes();
    }
}

export const onDevicePrompt = new DevicePromptActions();
