import { useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { useSelector } from 'react-redux';

import { zodResolver } from '@hookform/resolvers/zod';

import {
    type ChangeServerModalFields,
    type ChangeSuiteSyncServerValues,
    SUITE_SYNC_SERVER_TYPE_OPTIONS_MAP,
    type SuiteSyncServerTypeSelectValue,
    changeSuiteSyncServerSchema,
    selectSuiteSyncCustomRelayUrl,
} from '@suite-common/suite-sync';
import { injectChangeRelayUrl } from '@suite-common/suite-sync-types';
import { type SelectItemType } from '@suite-native/atoms';
import { useTranslate } from '@suite-native/intl';
import { useToast } from '@suite-native/toasts';
import { useServices } from '@trezor/dependency-injection';

export const useSuiteSyncRelayUrlForm = () => {
    const { translate } = useTranslate();
    const customRelayUrl = useSelector(selectSuiteSyncCustomRelayUrl);

    const { changeRelayUrl } = useServices(injectChangeRelayUrl);

    const { showToast } = useToast();

    const serverTypes = useMemo<SelectItemType<SuiteSyncServerTypeSelectValue>[]>(
        () => [
            {
                value: SUITE_SYNC_SERVER_TYPE_OPTIONS_MAP.default.value,
                label: translate(
                    'moduleSettings.items.features.suiteSync.relayUrl.serverType.default',
                ),
            },
            {
                value: SUITE_SYNC_SERVER_TYPE_OPTIONS_MAP.custom.value,
                label: translate(
                    'moduleSettings.items.features.suiteSync.relayUrl.serverType.custom',
                ),
            },
        ],
        [translate],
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

    const submit = (onSuccess?: () => void) =>
        form.handleSubmit(async values => {
            const relayUrl =
                values.server === SUITE_SYNC_SERVER_TYPE_OPTIONS_MAP.default.value
                    ? null
                    : values.customRelayUrl;

            await changeRelayUrl({ relayUrl });
            showToast({
                intent: 'brand',
                message: translate('moduleSettings.items.features.suiteSync.relayUrl.saved'),
            });
            onSuccess?.();
        })();

    return {
        form,
        serverTypes,
        submit,
    };
};
