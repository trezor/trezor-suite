import { Translation } from '@suite/intl';
import { Button } from '@trezor/components';

import { useReceiveContext } from '../../../components/ReceiveContext/receiveContext';
import { useBuyFormValue } from '../hooks/useBuyFormValue';
import { selectBuyFormIsReceiveAddressMissing } from '../state/buyFormSelectors';

export const BuyContinueButton = () => {
    const isReceiveAddressMissing = useBuyFormValue(selectBuyFormIsReceiveAddressMissing);

    const receiveContext = useReceiveContext();

    if (!isReceiveAddressMissing) {
        return null;
    }

    return (
        <Button
            onClick={() => receiveContext.open('accountModal')}
            intent="brand"
            margin={{ top: 16 }}
            size="large"
            minWidth={160}
            width="100%"
        >
            <Translation id="TR_CONTINUE" />
        </Button>
    );
};
