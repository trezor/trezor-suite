import { gotoThunk, selectSettingsBackRoute } from '@suite/router';
import { type Account } from '@suite-common/wallet-types';
import { Row } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import { useSelector } from '#src/hooks/suite/useSelector';

import { AccountDetails } from './AccountDetails';
import { PageHeaderBackButton } from '../PageHeaderBackButton';

interface AccountSubpageNameProps {
    selectedAccount: Account;
}

export const AccountSubpageName = ({ selectedAccount }: AccountSubpageNameProps) => {
    const { dispatch } = useServices(injectDispatch);
    const previousRoute = useSelector(selectSettingsBackRoute);

    const handleBackClick = () =>
        dispatch(gotoThunk({ routeName: previousRoute.name, params: previousRoute.params }));

    return (
        <Row alignItems="center" gap={16}>
            <PageHeaderBackButton onClick={handleBackClick} data-testid="@account-subpage/back" />
            <AccountDetails selectedAccount={selectedAccount} isBalanceShown />
        </Row>
    );
};
