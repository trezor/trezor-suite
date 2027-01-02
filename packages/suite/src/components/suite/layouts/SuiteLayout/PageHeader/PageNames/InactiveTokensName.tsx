import { Translation } from '@suite/intl';
import { gotoThunk } from '@suite/router';
import { Row } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import { BasicName } from './BasicName';
import { PageHeaderBackButton } from './PageHeaderBackButton';

export const InactiveTokensName = () => {
    const { dispatch } = useServices(injectDispatch);

    const goBack = () => dispatch(gotoThunk({ routeName: 'wallet-index', preserveParams: true }));

    return (
        <Row alignItems="center" gap={16}>
            <PageHeaderBackButton onClick={goBack} data-testid="@inactive-tokens/back" />
            <BasicName>
                <Translation id="TR_NAV_INACTIVE_TOKENS" />
            </BasicName>
        </Row>
    );
};
