import { Translation } from '@suite/intl';
import { Row, Spinner, Text } from '@trezor/components';

import { useWalletStatus } from './useWalletStatus';

/**
 * For a list of accounts or assets to choose from: while accounts are still being loaded it says
 * the list may be incomplete, so a missing entry does not look like a missing balance.
 */
export const ListIncompleteNote = () => {
    const { isDiscoveryRunning } = useWalletStatus();

    if (!isDiscoveryRunning) {
        return null;
    }

    return (
        <div role="status" data-testid="@north-star/list-incomplete">
            <Row gap={8}>
                <Spinner size={16} />
                <Text typographyStyle="body-sm" color="contentSecondary">
                    <Translation id="TR_NS_LIST_MAY_BE_INCOMPLETE" />
                </Text>
            </Row>
        </div>
    );
};
