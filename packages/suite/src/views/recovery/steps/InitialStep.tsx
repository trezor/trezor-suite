import { useDevice } from '@suite/device';
import { LearnMoreButton } from '@suite/external-links';
import { Translation, type TranslationKey } from '@suite/intl';
import { type DeviceKey } from '@suite-common/suite-types';
import { getCheckBackupUrl } from '@suite-common/suite-utils';
import { Card, Paragraph, StepList } from '@trezor/components';
import { DeviceModelInternal } from '@trezor/device-utils';

import { CheckItem } from '#src/components/suite/CheckItem';

const enterSeedInstructionsMap: Record<DeviceModelInternal, TranslationKey> = {
    [DeviceModelInternal.T1B1]: 'TR_SEED_WORDS_ENTER_COMPUTER',
    [DeviceModelInternal.T2T1]: 'TR_SEED_WORDS_ENTER_TOUCHSCREEN',
    [DeviceModelInternal.T2B1]: 'TR_SEED_WORDS_ENTER_BUTTONS',
    [DeviceModelInternal.T3B1]: 'TR_SEED_WORDS_ENTER_BUTTONS',
    [DeviceModelInternal.T3T1]: 'TR_SEED_WORDS_ENTER_TOUCHSCREEN',
    [DeviceModelInternal.T3W1]: 'TR_SEED_WORDS_ENTER_TOUCHSCREEN',
    [DeviceModelInternal.UNKNOWN]: 'TR_SEED_WORDS_ENTER_TOUCHSCREEN',
};

const checkRecoverySeedMap: Record<DeviceModelInternal, TranslationKey> = {
    T1B1: 'TR_CHECK_RECOVERY_SEED_DESC_T1B1',
    T2B1: 'TR_CHECK_RECOVERY_SEED_DESC_T3B1', // same as T3B1, same model, just different chip
    T2T1: 'TR_CHECK_RECOVERY_SEED_DESC_TOUCHSCREEN',
    T3B1: 'TR_CHECK_RECOVERY_SEED_DESC_T3B1',
    T3T1: 'TR_CHECK_RECOVERY_SEED_DESC_TOUCHSCREEN',
    T3W1: 'TR_CHECK_RECOVERY_SEED_DESC_TOUCHSCREEN',
    UNKNOWN: 'TR_CHECK_RECOVERY_SEED_DESC_TOUCHSCREEN',
};

type InitialStepProps = {
    isUnderstood: boolean;
    setIsUnderstood: (isUnderstood: boolean) => void;
    deviceKey: DeviceKey | undefined;
};

export const InitialStep = ({ isUnderstood, setIsUnderstood, deviceKey }: InitialStepProps) => {
    const { device } = useDevice(deviceKey);
    const deviceModelInternal = device?.features?.internal_model;

    if (!deviceModelInternal) {
        return null;
    }

    const isShamirBackupAvailable = device?.features?.capabilities?.includes('Capability_Shamir');
    const learnMoreUrl = getCheckBackupUrl(device);

    return (
        <>
            <StepList gap={24} titleGap={2} bulletGap={20}>
                <StepList.Item
                    title={
                        <Paragraph typographyStyle="body-sm" textWrap="pretty">
                            <Translation id={checkRecoverySeedMap[deviceModelInternal]} />
                        </Paragraph>
                    }
                >
                    <Paragraph
                        typographyStyle="body-xs"
                        intent="neutral"
                        priority="secondary"
                        margin={{ top: 4 }}
                    >
                        <Translation
                            id={
                                isShamirBackupAvailable
                                    ? 'TR_SEED_BACKUP_LENGTH_INCLUDING_SHAMIR'
                                    : 'TR_SEED_BACKUP_LENGTH'
                            }
                        />
                    </Paragraph>
                </StepList.Item>
                <StepList.Item
                    title={
                        <Paragraph typographyStyle="body-sm" textWrap="pretty">
                            <Translation id={enterSeedInstructionsMap[deviceModelInternal]} />
                        </Paragraph>
                    }
                >
                    <Paragraph
                        typographyStyle="body-xs"
                        intent="neutral"
                        priority="secondary"
                        margin={{ top: 4 }}
                    >
                        <Translation id="TR_ENTER_ALL_WORDS_IN_CORRECT" />
                    </Paragraph>
                </StepList.Item>
            </StepList>
            <Card margin={{ top: 32 }}>
                <CheckItem
                    data-testid="@recovery/user-understands-checkbox"
                    title={<Translation id="TR_DRY_RUN_CHECK_ITEM_TITLE" />}
                    description={<Translation id="TR_DRY_RUN_CHECK_ITEM_DESCRIPTION" />}
                    isChecked={isUnderstood}
                    link={learnMoreUrl && <LearnMoreButton url={learnMoreUrl} />}
                    onClick={() => setIsUnderstood(!isUnderstood)}
                />
            </Card>
        </>
    );
};
