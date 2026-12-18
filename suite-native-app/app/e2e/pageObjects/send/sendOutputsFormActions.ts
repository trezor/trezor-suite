import { expect as detoxExpect } from 'detox';

import { inputTextToElement, waitForVisible } from '../../support/utils';

class SendOutputsFormActions {
    private async dismissKeyboard() {
        if (device.getPlatform() === 'android') {
            await device.pressBack();
        } else {
            await element(by.text('Recipient & amount')).tap();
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
