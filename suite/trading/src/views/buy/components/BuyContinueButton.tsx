import { Translation } from '@suite/intl';
import { Button } from '@trezor/components';

import { useReceiveContext } from '../../../components/ReceiveContext/receiveContext';
import { useBuyFormCatalogSelector } from '../hooks/useBuyFormSelector';
import { selectBuyFormIsReceiveAddressMissing } from '../state/buyFormReceiveSelectors';

export const BuyContinueButton = () => {
    const isReceiveAddressMissing = useBuyFormCatalogSelector(selectBuyFormIsReceiveAddressMissing);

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
