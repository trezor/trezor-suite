import { events, injectDesktopAnalytics } from '@suite/analytics';
import { useTranslation } from '@suite/intl';
import { useDiscreetMode } from '@suite-common/discreet-mode';
import { Row, ShortcutBadge } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { EyeIcon, EyeSlashIcon } from '@trezor/icons';

import { TopBarButton } from './TopBarButton';

/** The sidebar's hide-balances control, moved to the top bar with its label and shortcut intact. */
export const HideBalancesButton = () => {
    const { analytics } = useServices(injectDesktopAnalytics);
    const { translationString } = useTranslation();
    const { isDiscreetMode, setIsDiscreetMode } = useDiscreetMode();
    const label = translationString(isDiscreetMode ? 'TR_SHOW_BALANCES' : 'TR_HIDE_BALANCES');

    const handleClick = () => {
        const isHidden = !isDiscreetMode;

        setIsDiscreetMode(isHidden);
        analytics.report({
            type: events.menuToggleDiscreetEvent.name,
            payload: { value: isHidden },
        });
    };

    return (
        <TopBarButton
            label={label}
            tooltip={
                <Row gap={8}>
                    {label}
                    <ShortcutBadge shortcut={['ALT', 'KEY_H']} />
                </Row>
            }
            icon={isDiscreetMode ? EyeSlashIcon : EyeIcon}
            onClick={handleClick}
            data-testid="@quickActions/hideBalances"
        />
    );
};
