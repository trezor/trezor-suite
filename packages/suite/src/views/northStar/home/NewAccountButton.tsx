import { Translation } from '@suite/intl';
import { Button } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { PlusIcon } from '@trezor/icons';
import { injectDispatch } from '@trezor/redux-utils';

import { northStarActions } from '../state/northStarSlice';

export const NewAccountButton = () => {
    const { dispatch } = useServices(injectDispatch);

    return (
        <Button
            size="small"
            intent="neutral"
            priority="secondary"
            iconLeft={PlusIcon}
            onClick={() => dispatch(northStarActions.setIsNewAccountDialogOpen(true))}
            data-testid="@north-star/home/new-account"
        >
            <Translation id="TR_NS_NEW_ACCOUNT" />
        </Button>
    );
};
