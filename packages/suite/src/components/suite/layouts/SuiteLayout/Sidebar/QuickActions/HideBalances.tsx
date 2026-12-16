import { events, injectDesktopAnalytics } from '@suite/analytics';
import { useDiscreetModeToggle } from '@suite/discreet-mode';
import { useTranslation } from '@suite/intl';
import { Row, ShortcutBadge } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { EyeIcon, EyeSlashIcon } from '@trezor/icons';
import { QuickActionButton } from '@trezor/product-components';

export const HideBalances = () => {
    const { analytics } = useServices(injectDesktopAnalytics);
    const { translationString } = useTranslation();
    const { isDiscreetMode, toggleDiscreetMode } = useDiscreetModeToggle();
    const translationLabel = isDiscreetMode ? 'TR_SHOW_BALANCES' : 'TR_HIDE_BALANCES';

    const handleDiscreetModeClick = () => {
        const newValue = !isDiscreetMode;
        toggleDiscreetMode();
        analytics.report({
            type: events.menuToggleDiscreetEvent.name,
            payload: { value: newValue },
        });
    };

    return (
        <QuickActionButton
            aria-label={translationString(translationLabel)}
            tooltip={{
                content: (
                    <Row gap={8}>
                        {translationString(translationLabel)}
                        <ShortcutBadge shortcut={['ALT', 'KEY_H']} />
                    </Row>
                ),
            }}
            onClick={handleDiscreetModeClick}
            data-testid="@quickActions/hideBalances"
            icon={isDiscreetMode ? EyeSlashIcon : EyeIcon}
        />
    );
};
