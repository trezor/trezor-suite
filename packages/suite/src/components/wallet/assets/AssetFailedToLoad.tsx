import { Translation } from '@suite/intl';
import { Note, Text } from '@trezor/components';
import { WarningIcon } from '@trezor/icons';

type AssetFailedToLoadProps = {
    /** In a card the note may wrap, as a card has room to grow; in a table row it must not. */
    canWrap?: boolean;
};

/** Says an account the asset may be in failed to load, so its balance can be short of what is held. */
export const AssetFailedToLoad = ({ canWrap = false }: AssetFailedToLoadProps) => {
    const note = (
        <Note intent="critical" icon={WarningIcon} data-testid="@asset-table/failed">
            <Translation id="TR_DASHBOARD_ASSET_FAILED" />
        </Note>
    );

    // Wrapped in a table cell, the note would make its row taller than the rows beside it.
    return canWrap ? note : <Text textWrap="nowrap">{note}</Text>;
};
