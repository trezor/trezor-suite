import { Translation } from '@suite/intl';
import { Note, Text } from '@trezor/components';
import { WarningIcon } from '@trezor/icons';

/** Says an account the asset may be in failed to load, so its balance can be short of what is held. */
export const AssetFailedToLoad = () => (
    // The note sits beside a balance in a narrow cell or card; wrapped, it would make its row
    // or card taller than the ones beside it.
    <Text textWrap="nowrap">
        <Note intent="critical" icon={WarningIcon} data-testid="@asset-table/failed">
            <Translation id="TR_DASHBOARD_ASSET_FAILED" />
        </Note>
    </Text>
);
