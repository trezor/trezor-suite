import { useSelector } from 'react-redux';

import { Translation } from '@suite/intl';
import { useTradingBuyCatalogQuery } from '@suite-common/trading';
import { Button } from '@trezor/components';

import { useReceiveContext } from '../../../components/ReceiveContext/receiveContext';
import {
    type BuyFormReceiveSelectorState,
    selectBuyFormIsReceiveAddressMissing,
} from '../state/buyFormReceiveSelectors';

export const BuyContinueButton = () => {
    const { data: buyCatalog } = useTradingBuyCatalogQuery();
    const isReceiveAddressMissing = useSelector((state: BuyFormReceiveSelectorState) =>
        selectBuyFormIsReceiveAddressMissing(state, buyCatalog?.buyInfo),
    );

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
