import { events, injectDesktopAnalytics } from '@suite/analytics';
import { useTranslation } from '@suite/intl';
import { useDiscreetMode } from '@suite-common/discreet-mode';
import { IconButton, Row, ShortcutBadge } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { EyeIcon, EyeSlashIcon } from '@trezor/icons';

export const DiscreetModeButton = () => {
    const { analytics } = useServices(injectDesktopAnalytics);
    const { translationString } = useTranslation();
    const { isDiscreetMode, setIsDiscreetMode } = useDiscreetMode();

    const label = translationString(isDiscreetMode ? 'TR_SHOW_BALANCES' : 'TR_HIDE_BALANCES');

    const handleClick = () => {
        const newValue = !isDiscreetMode;

        setIsDiscreetMode(newValue);
        analytics.report({
            type: events.menuToggleDiscreetEvent.name,
            payload: { value: newValue },
        });
    };

    return (
        <IconButton
            icon={isDiscreetMode ? EyeSlashIcon : EyeIcon}
            size="small"
            priority="secondary"
            intent="neutral"
            aria-label={label}
            tooltip={{
                content: (
                    <Row gap={8}>
                        {label}
                        <ShortcutBadge shortcut={['ALT', 'KEY_H']} />
                    </Row>
                ),
            }}
            onClick={handleClick}
            data-testid="@top-bar/discreet-mode"
        />
    );
};
