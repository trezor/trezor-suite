import { useMemo } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { useSelector } from 'react-redux';

import { zodResolver } from '@hookform/resolvers/zod';

import { Translation, type TranslationKey, useTranslation } from '@suite/intl';
import {
    type ChangeServerModalFields,
    type ChangeSuiteSyncServerValues,
    type CustomRelayUrlError,
    SUITE_SYNC_SERVER_TYPE_OPTIONS_MAP,
    type SuiteSyncServerTypeOption,
    changeSuiteSyncServerSchema,
    selectSuiteSyncCustomRelayUrl,
} from '@suite-common/suite-sync';
import { injectChangeRelayUrl } from '@suite-common/suite-sync-types';
import { Card, Column, Input, Modal, Select } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';

const getCustomRelayUrlErrorKey = (message: string | undefined): TranslationKey => {
    // TODO: react-hook-form types a field error message as `string` whatever its resolver reports, so the
    // code the schema reported is cast back here; remove the cast once react-hook-form infers the field
    // errors from the resolver.
    switch (message as CustomRelayUrlError) {
        case 'required':
            return 'TR_REQUIRED_FIELD';
        case 'invalidUrl':
            return 'TR_CUSTOM_BACKEND_INVALID_URL';
    }
};

type SelectSuiteSyncServerProps = {
    onCancel: () => void;
};

export const SelectSuiteSyncServer = ({ onCancel }: SelectSuiteSyncServerProps) => {
    const { translationString } = useTranslation();

    const { changeRelayUrl } = useServices(injectChangeRelayUrl);

    const customRelayUrl = useSelector(selectSuiteSyncCustomRelayUrl);

    const translatedOptionsMap = useMemo(
        () => [
            {
                value: SUITE_SYNC_SERVER_TYPE_OPTIONS_MAP.default.value,
                label: translationString('TR_SUITE_SYNC_SERVER_TREZOR_DEFAULT'),
            },
            {
                value: SUITE_SYNC_SERVER_TYPE_OPTIONS_MAP.custom.value,
                label: translationString('TR_SUITE_SYNC_SERVER_CUSTOM'),
            },
        ],
        [translationString],
    );

    const form = useForm<ChangeServerModalFields, unknown, ChangeSuiteSyncServerValues>({
        resolver: zodResolver(changeSuiteSyncServerSchema),
        defaultValues: {
            server: customRelayUrl
                ? SUITE_SYNC_SERVER_TYPE_OPTIONS_MAP.custom.value
                : SUITE_SYNC_SERVER_TYPE_OPTIONS_MAP.default.value,
            customRelayUrl,
        },
        mode: 'onSubmit',
        reValidateMode: 'onChange',
    });

    const { handleSubmit, control } = form;

    const watchedServer = useWatch({ control, name: 'server' });

    const onSubmit = handleSubmit(async values => {
        const relayUrl =
            values.server === SUITE_SYNC_SERVER_TYPE_OPTIONS_MAP.default.value
                ? null
                : values.customRelayUrl;

        await changeRelayUrl({ relayUrl });
        onCancel();
    });

    return (
        <Modal
            heading={<Translation id="TR_SUITE_SYNC_SERVER_MODAL" />}
            description={<Translation id="TR_SUITE_SYNC_SERVER_MODAL_DESCRIPTION" />}
            onCancel={onCancel}
            bottomContent={
                <>
                    <Modal.Button
                        onClick={onSubmit}
                        intent="brand"
                        data-testid="@settings/custom-relay-url-save-button"
                    >
                        <Translation id="TR_CONFIRM" />
                    </Modal.Button>
                    <Modal.Button onClick={onCancel} intent="neutral" priority="secondary">
                        <Translation id="TR_CANCEL" />
                    </Modal.Button>
                </>
            }
        >
            <form onSubmit={onSubmit}>
                <Card header={<Translation id="TR_SUITE_SYNC_SERVER" />}>
                    <Column gap={8}>
                        <Controller
                            name="server"
                            control={form.control}
                            render={({ field }) => (
                                <Select
                                    options={translatedOptionsMap}
                                    value={translatedOptionsMap.find(
                                        option => option.value === field.value,
                                    )}
                                    onChange={(selected: SuiteSyncServerTypeOption<string>) =>
                                        field.onChange(selected.value)
                                    }
                                    data-testid="@settings/suite-sync/server-type-select"
                                    openMenuOnFocus={false}
                                />
                            )}
                        />

                        {watchedServer === SUITE_SYNC_SERVER_TYPE_OPTIONS_MAP.custom.value && (
                            <Controller
                                name="customRelayUrl"
                                control={form.control}
                                render={({ field, fieldState }) => (
                                    <Input
                                        placeholder={translationString(
                                            'TR_SUITE_SYNC_SERVER_CUSTOM_PLACEHOLDER',
                                        )}
                                        value={field.value ?? ''}
                                        onChange={field.onChange}
                                        hasError={!!fieldState.error}
                                        bottomText={
                                            fieldState.error && (
                                                <Translation
                                                    id={getCustomRelayUrlErrorKey(
                                                        fieldState.error.message,
                                                    )}
                                                />
                                            )
                                        }
                                        data-testid="@settings/custom-relay-url-input"
                                    />
                                )}
                            />
                        )}
                    </Column>
                </Card>
            </form>
        </Modal>
    );
};
