import { Translation } from '@suite/intl';
import { Banner } from '@trezor/components';

type TradingFormOfferFeeEstimateErrorProps = {
    onRetry: () => void;
};

export const TradingFormOfferFeeEstimateError = ({
    onRetry,
}: TradingFormOfferFeeEstimateErrorProps) => (
    <Banner
        data-testid="@trading/form/fee-estimate-error"
        intent="warning"
        rightContent={
            <Banner.Button onClick={onRetry}>
                <Translation id="TR_TRY_AGAIN" />
            </Banner.Button>
        }
        description={<Translation id="TR_TRADING_FEE_ESTIMATE_FAILED" />}
    />
);
