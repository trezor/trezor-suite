import { Translation } from '@suite/intl';
import { openModal } from '@suite/modal';
import {
    selectAreWatchOnlyAccountsEnabled,
    setAreWatchOnlyAccountsEnabled,
} from '@suite-common/wallet-core';
import { Button, Row, Switch } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { SectionItem } from '@trezor/product-components';
import { injectDispatch } from '@trezor/redux-utils';

import { useSelector } from '#src/hooks/suite/useSelector';

export const WatchOnlyAccounts = () => {
    const { dispatch } = useServices(injectDispatch);
    const areEnabled = useSelector(selectAreWatchOnlyAccountsEnabled);

    return (
        <SectionItem
            title={<Translation id="TR_WATCH_ONLY_ACCOUNTS" />}
            description={<Translation id="TR_WATCH_ONLY_ACCOUNTS_DESCRIPTION" />}
            actions={
                <Row gap={16}>
                    {areEnabled && (
                        <Button
                            intent="neutral"
                            priority="secondary"
                            size="small"
                            onClick={() => dispatch(openModal({ type: 'add-watch-only-account' }))}
                            data-testid="@settings/add-watch-only-account-button"
                        >
                            <Translation id="TR_ADD_WATCH_ONLY_ACCOUNT" />
                        </Button>
                    )}
                    <Switch
                        isChecked={areEnabled}
                        onChange={() => dispatch(setAreWatchOnlyAccountsEnabled(!areEnabled))}
                        data-testid="@settings/watch-only-accounts-switch"
                    />
                </Row>
            }
        />
    );
};
