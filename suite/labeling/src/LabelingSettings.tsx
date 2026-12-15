import { type ReactNode, useState } from 'react';
import { useSelector } from 'react-redux';
import { type OptionProps } from 'react-select';

import { injectDesktopAnalytics } from '@suite/analytics';
import { useDevice } from '@suite/device';
import { LearnMoreButton } from '@suite/external-links';
import { Translation, type TranslationKey, useTranslation } from '@suite/intl';
import {
    metadataLabelingActions,
    metadataThunks,
    selectMetadataEnabled,
    selectMetadataInitiating,
    useLabelingDeviceState,
} from '@suite/metadata';
import { Anchor, SettingsAnchor } from '@suite/router';
import { SuiteSyncServers, suiteSyncErrorHandler } from '@suite/suite-sync';
import { events } from '@suite-common/analytics';
import { type MessageSystemRootState } from '@suite-common/message-system';
import {
    type WithSuiteSyncAndDeviceState,
    selectIsSuiteSyncEnabled,
    selectIsSuiteSyncFeatureAvailable,
    selectSuiteSyncInteraction,
} from '@suite-common/suite-sync';
import { injectTurnOffSuiteSync, injectTurnOnSuiteSync } from '@suite-common/suite-sync-types';
import { type DeviceKey } from '@suite-common/suite-types';
import { Banner, Box, Column, LoadingContent, SelectOption, Tooltip } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { InfoIcon } from '@trezor/icons';
import { SectionItem } from '@trezor/product-components';
import { injectDispatch } from '@trezor/redux-utils';
import { exhaustive } from '@trezor/type-utils';
import { HELP_CENTER_LABELING } from '@trezor/urls';
import { typedObjectValues } from '@trezor/utils';

import { LabelingSwitchToLegacyModal } from './LabelingSwitchToLegacyModal';

export type LabelingSelectValue = 'off' | 'suite-sync' | 'legacy';

type LabelingOption<T> = { label: T; value: LabelingSelectValue };
type LabelingOptionTranslated = LabelingOption<TranslationKey>;
type LabelingSettingsRootState = WithSuiteSyncAndDeviceState & MessageSystemRootState;

const LABELING_SELECT_OPTIONS_MAP: Record<LabelingSelectValue, LabelingOption<TranslationKey>> = {
    off: { label: 'TR_LABELING_OFF', value: 'off' },
    'suite-sync': { label: 'TR_LABELING_SECURE_SYNC', value: 'suite-sync' },
    legacy: { label: 'TR_LABELING_LEGACY', value: 'legacy' },
};

const LABELING_LEGACY_OPTION_LABEL = 'TR_LABELING_ON';

const LABELING_SELECT_OPTIONS = typedObjectValues(LABELING_SELECT_OPTIONS_MAP);

type LabelingTranslatedOption = LabelingOption<string> & {
    tooltipContent?: ReactNode;
};

const LABELING_SELECT_TEST_ID = '@settings/labeling-select';

const LabelingOption = ({
    children,
    data,
    isDisabled,
    ...rest
}: OptionProps<LabelingTranslatedOption, false>) => (
    <SelectOption
        {...rest}
        data={data}
        isDisabled={isDisabled}
        size="small"
        data-testid={LABELING_SELECT_TEST_ID}
    >
        <Tooltip
            content={data.tooltipContent}
            isActive={isDisabled && !!data.tooltipContent}
            cursor={isDisabled ? 'default' : 'pointer'}
        >
            <Box width="100%">{children}</Box>
        </Tooltip>
    </SelectOption>
);

type LabelingSettingsProps = {
    deviceKey: DeviceKey | undefined;
};

export const LabelingSettings = ({ deviceKey }: LabelingSettingsProps) => {
    const { translationString } = useTranslation();

    const { analytics, turnOffSuiteSync, turnOnSuiteSync, dispatch } = useServices(
        injectDesktopAnalytics,
        injectTurnOffSuiteSync,
        injectTurnOnSuiteSync,
        injectDispatch,
    );

    const [legacyModalWarningVisible, setLegacyModalWarningVisible] = useState(false);
    const { device } = useDevice(deviceKey);
    const deviceStaticSessionId = device?.state?.staticSessionId;
    const { isDeviceLabelingDisabled } = useLabelingDeviceState(deviceKey);

    const showSuiteSync = useSelector((state: LabelingSettingsRootState) =>
        selectIsSuiteSyncFeatureAvailable(state),
    );
    const isSuiteSyncEnabled = useSelector((state: LabelingSettingsRootState) =>
        selectIsSuiteSyncEnabled(state),
    );
    const suiteSyncInteraction = useSelector((state: LabelingSettingsRootState) =>
        selectSuiteSyncInteraction(state, deviceStaticSessionId ?? null),
    );
    const isSuiteSyncUnsupported = suiteSyncInteraction === 'unsupported';

    const isMetadataEnabled = useSelector(selectMetadataEnabled);
    const isMetadataInitiating = useSelector(selectMetadataInitiating);

    const translatedOptions: LabelingTranslatedOption[] = LABELING_SELECT_OPTIONS.map(option => ({
        ...option,
        label:
            !showSuiteSync && option.value === 'legacy'
                ? translationString(LABELING_LEGACY_OPTION_LABEL)
                : translationString(option.label),
        tooltipContent:
            option.value === 'legacy' && isDeviceLabelingDisabled
                ? translationString('TR_LABELING_LEGACY_DISABLED_TOOLTIP')
                : undefined,
    })).filter(option => option.value !== 'suite-sync' || showSuiteSync);

    const handleLegacyOptionSelect = async () => {
        await turnOffSuiteSync();
        if (isMetadataEnabled === false) {
            dispatch(metadataLabelingActions.initThunk(true));
        }
    };

    const handleOnChange = async (selected: LabelingOptionTranslated) => {
        const { value } = selected;

        // show a warning legacy modal when user selects legacy option while using Suite Sync
        if (value === 'legacy' && isSuiteSyncEnabled) {
            setLegacyModalWarningVisible(true);

            return;
        }

        switch (value) {
            case 'off':
                if (isMetadataEnabled) {
                    dispatch(metadataThunks.disableMetadata());
                }

                await turnOffSuiteSync();
                break;

            case 'suite-sync': {
                const result = await turnOnSuiteSync({ deviceStaticSessionId });
                if (!result.success && deviceStaticSessionId !== undefined) {
                    suiteSyncErrorHandler({ deviceStaticSessionId, dispatch, error: result.error });
                }

                break;
            }

            case 'legacy':
                await handleLegacyOptionSelect();
                break;

            default:
                exhaustive(value);
        }

        analytics.report({
            type: events.settingsGeneralLabelingEvent.name,
            payload: {
                value,
            },
        });
    };

    const getSelectedOption = () => {
        const LABELING_SELECT_TRANSLATED_OPTIONS_MAP = translatedOptions.reduce(
            (acc, option) => {
                acc[option.value] = option;

                return acc;
            },
            {} as Record<LabelingSelectValue, LabelingOption<string>>,
        );

        if (showSuiteSync) {
            if (isSuiteSyncEnabled) return LABELING_SELECT_TRANSLATED_OPTIONS_MAP['suite-sync'];
            if (isMetadataEnabled) return LABELING_SELECT_TRANSLATED_OPTIONS_MAP.legacy;

            return LABELING_SELECT_TRANSLATED_OPTIONS_MAP.off;
        }

        return isMetadataEnabled
            ? {
                  ...LABELING_SELECT_TRANSLATED_OPTIONS_MAP.legacy,
                  label: translationString(LABELING_LEGACY_OPTION_LABEL),
              }
            : LABELING_SELECT_TRANSLATED_OPTIONS_MAP.off;
    };

    const isOptionDisabled = (option: LabelingSelectValue) => {
        switch (option) {
            case 'legacy':
                return isDeviceLabelingDisabled;
            default:
                return false;
        }
    };

    return (
        <>
            {legacyModalWarningVisible && (
                <LabelingSwitchToLegacyModal
                    onClose={() => setLegacyModalWarningVisible(false)}
                    onSwitch={async () => {
                        await handleLegacyOptionSelect();
                        setLegacyModalWarningVisible(false);
                    }}
                />
            )}
            <Anchor anchorId={SettingsAnchor.Labeling}>
                {({ anchorId, anchorRef, shouldHighlight }) => (
                    <SectionItem
                        data-testid={anchorId}
                        ref={anchorRef}
                        shouldHighlight={shouldHighlight}
                        title={
                            <LoadingContent
                                isLoading={isMetadataInitiating}
                                isSuccessful={isMetadataEnabled}
                            >
                                <Translation id="TR_LABELING_ENABLED" />
                            </LoadingContent>
                        }
                        description={<Translation id="TR_LABELING_FEATURE_ALLOWS" />}
                        bottomContent={
                            <Column gap={8} alignItems="flex-start">
                                {showSuiteSync && isSuiteSyncUnsupported && (
                                    <Banner
                                        intent="neutral"
                                        icon={InfoIcon}
                                        description={
                                            <Translation id="TR_NOT_SUPPORTED_ON_THIS_DEVICE" />
                                        }
                                    />
                                )}
                                <LearnMoreButton url={HELP_CENTER_LABELING} />
                            </Column>
                        }
                        actions={
                            <SectionItem.Select
                                options={translatedOptions}
                                value={getSelectedOption()}
                                onChange={handleOnChange}
                                components={{ Option: LabelingOption }}
                                data-testid={LABELING_SELECT_TEST_ID}
                                isDisabled={isDeviceLabelingDisabled && !showSuiteSync}
                                isOptionDisabled={option => isOptionDisabled(option.value)}
                            />
                        }
                    />
                )}
            </Anchor>
            {isSuiteSyncEnabled && <SuiteSyncServers />}
        </>
    );
};
