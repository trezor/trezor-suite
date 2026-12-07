import {
    CollapsibleFeesHeader,
    MaximumFee,
    TronFee,
    useFeesContext,
    type useTransactionMaxFee,
} from '@suite/fees';
import { Card, Row } from '@trezor/components';

export type TradingExchangeNetworkFeeModalTotalProps = {
    txMaxFee: ReturnType<typeof useTransactionMaxFee>;
};

export const TradingExchangeNetworkFeeModalTotal = ({
    txMaxFee,
}: TradingExchangeNetworkFeeModalTotalProps) => {
    const { networkType } = useFeesContext();

    return (
        <Card type="contrast" paddingType="small">
            <Row justifyContent="space-between" gap={12}>
                <CollapsibleFeesHeader
                    label="TR_TOTAL"
                    typographyStyle="body-md"
                    supportsAdjustableFees
                />
                {networkType === 'tron' ? (
                    <TronFee typographyStyle="body-md" />
                ) : (
                    <MaximumFee typographyStyle="body-md" txMaxFee={txMaxFee} />
                )}
            </Row>
        </Card>
    );
};
