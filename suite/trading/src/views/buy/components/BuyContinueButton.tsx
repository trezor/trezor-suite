import { Translation } from '@suite/intl';
import { useTradingBuyCatalogQuery } from '@suite-common/trading';
import { Button } from '@trezor/components';

import { useReceiveContext } from '../../../components/ReceiveContext/receiveContext';
import { useBuyFormAsset } from '../hooks/useBuyFormAsset';
import { useBuyFormSelector } from '../hooks/useBuyFormSelector';
import { selectBuyFormIsReceiveAddressMissing } from '../state/buyFormReceiveSelectors';

export const BuyContinueButton = () => {
    const asset = useBuyFormAsset();
    const { data: buyCatalog } = useTradingBuyCatalogQuery();
    const isReceiveAddressMissing = useBuyFormSelector(state =>
        selectBuyFormIsReceiveAddressMissing(state, asset, buyCatalog?.buyInfo),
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
