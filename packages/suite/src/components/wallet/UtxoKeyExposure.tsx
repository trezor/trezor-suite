import { Translation, type TranslationKey } from '@suite/intl';
import { type KeyExposure } from '@suite-common/key-exposure';
import { Badge, type BadgeIntent, Tooltip } from '@trezor/components';
import { KeyIcon } from '@trezor/icons';

const BADGE_LABEL_IDS = {
    'spent-from': 'TR_KEY_EXPOSURE_BADGE_SPENT_FROM',
    'key-visible': 'TR_KEY_EXPOSURE_BADGE_KEY_VISIBLE',
} as const satisfies Record<KeyExposure, TranslationKey>;

const TOOLTIP_IDS = {
    'spent-from': 'TR_KEY_EXPOSURE_TOOLTIP_SPENT_FROM',
    'key-visible': 'TR_KEY_EXPOSURE_TOOLTIP_KEY_VISIBLE',
} as const satisfies Record<KeyExposure, TranslationKey>;

// On a taproot account every funded address is key-visible and nothing within the account can
// change that, so the badge stays neutral there and `warning` is reserved for the case the user
// can actually act on.
const BADGE_INTENTS = {
    'spent-from': 'warning',
    'key-visible': 'neutral',
} as const satisfies Record<KeyExposure, BadgeIntent>;

type UtxoKeyExposureProps = {
    exposure: KeyExposure;
};

export const UtxoKeyExposure = ({ exposure }: UtxoKeyExposureProps) => (
    <Tooltip content={<Translation id={TOOLTIP_IDS[exposure]} />}>
        <Badge intent={BADGE_INTENTS[exposure]} size="small" iconLeft={KeyIcon}>
            <Translation id={BADGE_LABEL_IDS[exposure]} />
        </Badge>
    </Tooltip>
);
