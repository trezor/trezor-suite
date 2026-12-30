import { events, injectDesktopAnalytics } from '@suite/analytics';
import { Translation } from '@suite/intl';
import { SettingsAnchor } from '@suite/router';
import { selectTorOnionLinks, suiteSettingsActions } from '@suite/settings';
import { selectIsTorEnabled, selectIsTorEnabling } from '@suite/tor';
import { Switch } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import { AnchoredSectionItem } from '#src/components/settings/AnchoredSectionItem';
import { useSelector } from '#src/hooks/suite/useSelector';
/* keep torOnionLinks value as it is but hide this section when tor is off.
   when tor is off this value has no effect anyway (handled by ExternalLink hook) */
export const TorOnionLinks = () => {
    const torOnionLinks = useSelector(selectTorOnionLinks);
    const isTorEnabled = useSelector(selectIsTorEnabled);
    const isTorEnabling = useSelector(selectIsTorEnabling);
    const { analytics, dispatch } = useServices(injectDesktopAnalytics, injectDispatch);
    const handleChange = () => {
        dispatch(suiteSettingsActions.setOnionLinks(!torOnionLinks));
        analytics.report({
            type: events.settingsTorOnionLinksEvent.name,
            payload: {
                value: !torOnionLinks,
            },
        });
    };

    if (!isTorEnabled && !isTorEnabling) {
        return null;
    }

    return (
        <AnchoredSectionItem
            anchorId={SettingsAnchor.TorOnionLinks}
            title={<Translation id="TR_ONION_LINKS_TITLE" />}
            description={<Translation id="TR_ONION_LINKS_DESCRIPTION" />}
            actions={
                <Switch
                    data-testid="@settings/general/onion-links-switch"
                    isChecked={torOnionLinks}
                    onChange={handleChange}
                />
            }
        />
    );
};
