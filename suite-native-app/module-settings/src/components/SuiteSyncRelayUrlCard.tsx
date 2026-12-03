import {
    type CustomRelayUrlError,
    SUITE_SYNC_SERVER_TYPE_OPTIONS_MAP,
    type SuiteSyncServerTypeSelectValue,
} from '@suite-common/suite-sync';
import { Button, Card, Select, VStack } from '@suite-native/atoms';
import { Form, TextInputField, useWatch } from '@suite-native/forms';
import { Translation, type TxKeyPath, useTranslate } from '@suite-native/intl';

import { useSuiteSyncRelayUrlForm } from '../hooks/useSuiteSyncRelayUrlForm';

const getCustomRelayUrlErrorKey = (error: CustomRelayUrlError): TxKeyPath => {
    switch (error) {
        case 'required':
            return 'moduleSettings.items.features.suiteSync.relayUrl.customUrlInput.required';
        case 'invalidUrl':
            return 'moduleSettings.items.features.suiteSync.relayUrl.customUrlInput.invalidUrl';
    }
};

export const SuiteSyncRelayUrlCard = () => {
    const { translate } = useTranslate();
    const { form, serverTypes, submit } = useSuiteSyncRelayUrlForm();

    const server = useWatch({ control: form.control, name: 'server' });

    const setServer = (value: SuiteSyncServerTypeSelectValue) =>
        form.setValue('server', value, { shouldDirty: true });

    return (
        <Card>
            <Form form={form}>
                <VStack spacing="sp16">
                    <Select<SuiteSyncServerTypeSelectValue>
                        title={
                            <Translation id="moduleSettings.items.features.suiteSync.relayUrl.serverType.label" />
                        }
                        items={serverTypes}
                        value={server}
                        onSelectItem={setServer}
                        labelType="innerLabel"
                    />
                    {server === SUITE_SYNC_SERVER_TYPE_OPTIONS_MAP.custom.value && (
                        <TextInputField
                            name="customRelayUrl"
                            label={translate(
                                'moduleSettings.items.features.suiteSync.relayUrl.customUrlInput.label',
                            )}
                            autoCapitalize="none"
                            keyboardType="url"
                            getErrorKey={getCustomRelayUrlErrorKey}
                        />
                    )}
                    <Button onPress={() => submit()}>
                        <Translation id="generic.buttons.confirm" />
                    </Button>
                </VStack>
            </Form>
        </Card>
    );
};
