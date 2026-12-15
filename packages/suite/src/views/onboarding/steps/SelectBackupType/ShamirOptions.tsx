import { satisfies } from 'semver';

import { Translation } from '@suite/intl';
import { type DeviceRootState, selectDeviceByKey } from '@suite-common/device';
import { type BackupType, type DeviceKey } from '@suite-common/suite-types';
import { Badge, Tooltip } from '@trezor/components';
import { getFirmwareVersion } from '@trezor/device-utils';

import { useLayoutSize } from '#src/hooks/suite/useLayoutSize';
import { useSelector } from '#src/hooks/suite/useSelector';

import { DefaultTag } from './DefaultTag';
import { OptionWithContent } from './OptionWithContent';

const UpgradableToMultiTag = () => {
    const { isBelowTablet } = useLayoutSize();

    return (
        <Badge intent="neutral" margin={{ left: 8 }} size={isBelowTablet ? 'small' : undefined}>
            <Translation id="TR_ONBOARDING_BACKUP_TYPE_UPGRADABLE_TO_MULTI" />
        </Badge>
    );
};

const AdvancedTag = () => {
    const { isBelowTablet } = useLayoutSize();

    return (
        <Badge intent="neutral" margin={{ left: 8 }} size={isBelowTablet ? 'small' : undefined}>
            <Translation id="TR_ONBOARDING_BACKUP_TYPE_ADVANCED" />
        </Badge>
    );
};

type ShamirOptionsProps = {
    selected: BackupType;
    onSelect: (value: BackupType) => void;
    defaultType: BackupType;
    deviceKey: DeviceKey | undefined;
};

export const ShamirOptions = ({
    defaultType,
    onSelect,
    selected,
    deviceKey,
}: ShamirOptionsProps) => {
    const device = useSelector((state: DeviceRootState) => selectDeviceByKey(state, deviceKey));
    const firmwareVersion = getFirmwareVersion(device);

    const is1of1shamirSupportedByFirmware = satisfies(firmwareVersion, '>=2.7.1');

    return (
        <>
            <OptionWithContent
                onSelect={onSelect}
                selected={selected}
                value="shamir-single"
                disabled={!is1of1shamirSupportedByFirmware}
                tooltip={
                    is1of1shamirSupportedByFirmware ? undefined : (
                        <Translation id="TR_CREATE_WALLET_DEFAULT_OPTION_DISABLED_TOOLTIP" />
                    )
                }
                tags={
                    defaultType === 'shamir-single' ? (
                        <Tooltip
                            content={<Translation id="TR_CREATE_WALLET_DEFAULT_OPTION_TOOLTIP" />}
                        >
                            <DefaultTag />
                        </Tooltip>
                    ) : (
                        <UpgradableToMultiTag />
                    )
                }
            >
                <Translation id="TR_ONBOARDING_SEED_TYPE_SINGLE_SEED_DESCRIPTION" />
            </OptionWithContent>

            <OptionWithContent
                onSelect={onSelect}
                selected={selected}
                value="shamir-advanced"
                tags={
                    <>
                        {defaultType === 'shamir-advanced' && <DefaultTag />}
                        <AdvancedTag />
                    </>
                }
            >
                <Translation id="TR_ONBOARDING_SEED_TYPE_ADVANCED_DESCRIPTION" />
            </OptionWithContent>
        </>
    );
};
