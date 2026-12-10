import { Translation } from '@suite/intl';
import { Note, Text } from '@trezor/components';
import { WarningIcon } from '@trezor/icons';

/** Says an account the asset may be in failed to load, so its balance can be short of what is held. */
export const AssetFailedToLoad = () => (
    // A table cell is narrow, and a wrapped note would make its row taller than the others.
    <Text textWrap="nowrap">
        <Note intent="critical" icon={WarningIcon} data-testid="@asset-table/failed">
            <Translation id="TR_DASHBOARD_ASSET_FAILED" />
        </Note>
    </Text>
);
