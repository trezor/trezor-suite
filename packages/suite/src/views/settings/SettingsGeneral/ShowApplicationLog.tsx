import { Translation } from '@suite/intl';
import { SettingsAnchor } from '@suite/router';
import { SectionItem } from '@trezor/product-components';

import { AnchoredSectionItem } from '#src/components/settings/AnchoredSectionItem';
import { useModalLoader } from '#src/hooks/suite/useModalLoader';

export const ShowApplicationLog = () => {
    const { open, preload, isLoading } = useModalLoader();

    const handleClick = () => open({ type: 'application-log' });
    const handlePreload = () => preload('application-log');

    return (
        <AnchoredSectionItem
            anchorId={SettingsAnchor.ShowLog}
            title={<Translation id="TR_LOG" />}
            description={<Translation id="TR_LOG_DESCRIPTION" />}
            actions={
                <SectionItem.Button
                    onClick={handleClick}
                    onMouseEnter={handlePreload}
                    onFocus={handlePreload}
                    isLoading={isLoading}
                    intent="brand"
                    data-testid="@settings/show-log-button"
                >
                    <Translation id="TR_SHOW_LOG" />
                </SectionItem.Button>
            }
        />
    );
};
