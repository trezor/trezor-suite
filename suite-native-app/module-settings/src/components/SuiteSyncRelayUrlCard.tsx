import { Controller, useWatch } from 'react-hook-form';

import {
    type CustomRelayUrlError,
    SUITE_SYNC_SERVER_TYPE_OPTIONS_MAP,
    type SuiteSyncServerTypeSelectValue,
} from '@suite-common/suite-sync';
import { Button, Card, Input, InputWrapper, Select, VStack } from '@suite-native/atoms';
import { Translation, type TxKeyPath, useTranslate } from '@suite-native/intl';

import { useSuiteSyncRelayUrlForm } from '../hooks/useSuiteSyncRelayUrlForm';

const getCustomRelayUrlErrorKey = (message: string | undefined): TxKeyPath => {
    // TODO: react-hook-form types a field error message as `string` whatever its resolver reports, so the
    // code the schema reported is cast back here; remove the cast once react-hook-form infers the field
    // errors from the resolver.
    switch (message as CustomRelayUrlError) {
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
                    <Controller
                        name="customRelayUrl"
                        control={form.control}
                        render={({ field, fieldState }) => (
                            <InputWrapper
                                error={
                                    fieldState.error &&
                                    getCustomRelayUrlErrorKey(fieldState.error.message)
                                }
                            >
                                <Input
                                    label={translate(
                                        'moduleSettings.items.features.suiteSync.relayUrl.customUrlInput.label',
                                    )}
                                    value={field.value ?? ''}
                                    onChangeText={field.onChange}
                                    onBlur={field.onBlur}
                                    hasError={!!fieldState.error}
                                    autoCapitalize="none"
                                    keyboardType="url"
                                />
                            </InputWrapper>
                        )}
                    />
                )}
                <Button onPress={() => submit()}>
                    <Translation id="generic.buttons.confirm" />
                </Button>
            </VStack>
        </Card>
    );
};
