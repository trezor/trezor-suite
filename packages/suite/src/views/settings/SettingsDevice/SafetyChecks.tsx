import { Translation } from '@suite/intl';
import { SettingsAnchor } from '@suite/router';
import { SectionItem } from '@trezor/product-components';

import { AnchoredSectionItem } from '#src/components/settings/AnchoredSectionItem';
import { useModalLoader } from '#src/hooks/suite/useModalLoader';

interface SafetyChecksProps {
    isDeviceLocked: boolean;
}

export const SafetyChecks = ({ isDeviceLocked }: SafetyChecksProps) => {
    const { open, preload, isLoading } = useModalLoader();

    const handleClick = () => open({ type: 'safety-checks' });
    const handlePreload = () => preload('safety-checks');

    return (
        <AnchoredSectionItem
            anchorId={SettingsAnchor.SafetyChecks}
            title={<Translation id="TR_DEVICE_SETTINGS_SAFETY_CHECKS_TITLE" />}
            description={<Translation id="TR_DEVICE_SETTINGS_SAFETY_CHECKS_DESC" />}
            actions={
                <SectionItem.Button
                    intent="brand"
                    onClick={handleClick}
                    onMouseEnter={handlePreload}
                    onFocus={handlePreload}
                    isLoading={isLoading}
                    data-testid="@settings/device/safety-checks-button"
                    isDisabled={isDeviceLocked}
                    tooltip={{
                        isActive: isDeviceLocked,
                        content: <Translation id="TR_SETTINGS_DEVICE_BANNER_TITLE_REMEMBERED" />,
                    }}
                >
                    <Translation id="TR_DEVICE_SETTINGS_SAFETY_CHECKS_BUTTON" />
                </SectionItem.Button>
            }
        />
    );
};
