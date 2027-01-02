import { Translation } from '@suite/intl';
import { SettingsAnchor } from '@suite/router';
import { useServices } from '@trezor/dependency-injection';
import { SectionItem } from '@trezor/product-components';
import { injectDispatch } from '@trezor/redux-utils';

import { resetSuiteAppThunk } from '#src/actions/suite/suiteThunks';
import { AnchoredSectionItem } from '#src/components/settings/AnchoredSectionItem';

export const ClearStorage = () => {
    const { dispatch } = useServices(injectDispatch);

    const handleClick = async () => {
        await dispatch(resetSuiteAppThunk());
    };

    return (
        <AnchoredSectionItem
            anchorId={SettingsAnchor.ClearStorage}
            title={<Translation id="TR_SUITE_STORAGE" />}
            description={<Translation id="TR_CLEAR_STORAGE_DESCRIPTION" />}
            actions={
                <SectionItem.Button
                    onClick={handleClick}
                    intent="warning"
                    data-testid="@settings/reset-app-button"
                >
                    <Translation id="TR_CLEAR_STORAGE" />
                </SectionItem.Button>
            }
        />
    );
};
