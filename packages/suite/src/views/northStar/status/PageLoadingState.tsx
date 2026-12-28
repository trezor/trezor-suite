import { Translation } from '@suite/intl';
import { Row, Spinner, Text } from '@trezor/components';

/**
 * Shown in place of a page whose account or asset is not known yet because accounts are still
 * being loaded. Once they are in, the page shows or says that it is not in this wallet.
 */
export const PageLoadingState = () => (
    <div role="status" data-testid="@north-star/page-loading">
        <Row gap={12}>
            <Spinner size={24} />
            <Text typographyStyle="body-md" color="contentSecondary">
                <Translation id="TR_NS_STATUS_LOADING_ACCOUNTS" />
            </Text>
        </Row>
    </div>
);
