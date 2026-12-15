import { expect as detoxExpect } from 'detox';

import { inputTextToElement, platform, waitForVisible } from '../../support/utils';

class SendOutputsFormActions {
    // The keyboard covers the fields below; iOS has no back key, so tap the heading instead.
    private async dismissKeyboard() {
        if (platform === 'android') {
            await device.pressBack();
        } else {
            await element(by.id('@send/recipients-title')).tap();
        }
    }

    async waitForScreen() {
        await waitForVisible(by.id('@screen/SendOutputs'));
    }

    async fillForm(values: { address?: string; amount?: string }[]) {
        await detoxExpect(element(by.id(`@screen/SendOutputs`))).toBeVisible();

        for (const [index, value] of values.entries()) {
            const { address, amount } = value;
            if (address) {
                await inputTextToElement(element(by.id(`outputs.${index}.address`)), address);
                await this.dismissKeyboard();
            }
            if (amount) {
                await inputTextToElement(element(by.id(`outputs.${index}.amount`)), amount);
                await this.dismissKeyboard();
            }
        }
    }

    async clearForm() {
        await element(by.id(/^outputs\.\d+\.address$/)).clearText();
        await element(by.id(/^outputs\.\d+\.amount$/)).clearText();
        await this.dismissKeyboard();
    }

    async submitForm() {
        await element(by.id('@screen/mainScrollView')).scrollTo('bottom');
        await element(by.id('@send/form-submit-button')).tap();
    }
}

export const onSendOutputsForm = new SendOutputsFormActions();
