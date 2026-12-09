import { Translation } from '@suite/intl';
import { Icon, Row, Text } from '@trezor/components';
import { WarningIcon } from '@trezor/icons';

/** Says an account the asset may be in failed to load, so its balance can be short of what is held. */
export const AssetFailedToLoad = () => (
    <Text
        intent="critical"
        typographyStyle="body-sm"
        textWrap="nowrap"
        data-testid="@asset-table/failed"
    >
        <Row gap={4}>
            <Icon as={WarningIcon} intent="critical" size={14} />
            <Translation id="TR_DASHBOARD_ASSET_FAILED" />
        </Row>
    </Text>
);
