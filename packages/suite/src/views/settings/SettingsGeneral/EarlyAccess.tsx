import { injectDesktopApi } from '@suite/desktop-app-api';
import { openEarlyAccessSetup, selectDesktopUpdateAllowPrerelease } from '@suite/desktop-update';
import { Translation } from '@suite/intl';
import { SettingsAnchor } from '@suite/router';
import { Row } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { SectionItem } from '@trezor/product-components';
import { injectDispatch } from '@trezor/redux-utils';

import { AnchoredSectionItem } from '#src/components/settings/AnchoredSectionItem';
import { useSelector } from '#src/hooks/suite/useSelector';

export const EarlyAccess = () => {
    const allowPrerelease = useSelector(selectDesktopUpdateAllowPrerelease);
    const { desktopApi, dispatch } = useServices(injectDispatch, injectDesktopApi);

    const setupEarlyAccess = () => {
        dispatch(openEarlyAccessSetup(allowPrerelease));
        desktopApi.cancelUpdate(); // stop downloading the update if it is in progress to prevent confusing state switching
    };

    return (
        <AnchoredSectionItem
            anchorId={SettingsAnchor.EarlyAccess}
            title={
                <Translation id={allowPrerelease ? 'TR_EARLY_ACCESS_ENABLED' : 'TR_EARLY_ACCESS'} />
            }
            description={
                <Row alignItems="center">
                    <Translation
                        id={
                            allowPrerelease
                                ? 'TR_EARLY_ACCESS_DESCRIPTION_ENABLED'
                                : 'TR_EARLY_ACCESS_DESCRIPTION'
                        }
                    />
                </Row>
            }
            actions={
                <SectionItem.Button
                    onClick={setupEarlyAccess}
                    intent="brand"
                    data-testid="@settings/early-access-join-button"
                >
                    <Translation
                        id={allowPrerelease ? 'TR_EARLY_ACCESS_DISABLE' : 'TR_EARLY_ACCESS_ENABLE'}
                    />
                </SectionItem.Button>
            }
        />
    );
};
