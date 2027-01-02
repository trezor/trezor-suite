import { Translation } from '@suite/intl';
import { gotoThunk } from '@suite/router';
import { Row } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import { BasicName } from './BasicName';
import { PageHeaderBackButton } from './PageHeaderBackButton';

type HiddenTokensNameProps = {
    isAccountScoped?: boolean;
};

export const HiddenTokensName = ({ isAccountScoped = false }: HiddenTokensNameProps) => {
    const { dispatch } = useServices(injectDispatch);

    const goBack = () =>
        dispatch(
            isAccountScoped
                ? gotoThunk({ routeName: 'wallet-index', preserveParams: true })
                : gotoThunk({ routeName: 'suite-index' }),
        );

    return (
        <Row alignItems="center" gap={16}>
            <PageHeaderBackButton onClick={goBack} data-testid="@hidden-tokens/back" />
            <BasicName>
                <Translation id="TR_HIDDEN_TOKENS" />
            </BasicName>
        </Row>
    );
};
