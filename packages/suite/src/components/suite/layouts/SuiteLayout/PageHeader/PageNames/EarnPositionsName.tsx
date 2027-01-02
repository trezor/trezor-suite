import { Translation } from '@suite/intl';
import { gotoThunk } from '@suite/router';
import { Row } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import { BasicName } from './BasicName';
import { PageHeaderBackButton } from './PageHeaderBackButton';

export const EarnPositionsName = () => {
    const { dispatch } = useServices(injectDispatch);

    const onBackButtonClick = () => {
        dispatch(gotoThunk({ routeName: 'suite-earn' }));
    };

    return (
        <Row alignItems="center" gap={16}>
            <PageHeaderBackButton onClick={onBackButtonClick} data-testid="@earn/positions/back" />

            <BasicName>
                <Translation id="TR_EARN_MY_POSITIONS" />
            </BasicName>
        </Row>
    );
};
