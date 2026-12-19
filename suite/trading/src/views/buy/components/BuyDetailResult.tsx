import { Translation, type TranslationKey } from '@suite/intl';
import { tradingThunks } from '@suite-common/trading';
import { Button, Illustration } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import { DetailStatusLink } from '../../../components/Detail/DetailStatusLink';
import { DetailTerminalDetails } from '../../../components/Detail/DetailTerminalDetails';
import { DetailTerminalState } from '../../../components/Detail/DetailTerminalState';
import { leaveTradingFlowThunk } from '../../../tradingFlow/tradingFlowThunks';
import { useBuyDetailTrade } from '../hooks/useBuyDetailTrade';
import { type BuyDetailStatusStep } from '../utils/buyDetailUtils';

type BuyDetailResultType = Extract<BuyDetailStatusStep, 'success' | 'error'>;

type BuyDetailResultMessages = {
    title: TranslationKey;
    description: TranslationKey;
    button: TranslationKey;
};

const RESULT_MESSAGES: Record<BuyDetailResultType, BuyDetailResultMessages> = {
    success: {
        title: 'TR_BUY_DETAIL_COMPLETE_TITLE',
        description: 'TR_BUY_DETAIL_COMPLETE_TEXT',
        button: 'TR_BUY_DETAIL_COMPLETE_BUTTON',
    },
    error: {
        title: 'TR_BUY_DETAIL_FAILED_TITLE',
        description: 'TR_BUY_DETAIL_FAILED_TEXT',
        button: 'TR_BUY_DETAIL_FAILED_BUTTON',
    },
};

type BuyDetailResultProps = {
    result: BuyDetailResultType;
};

export const BuyDetailResult = ({ result }: BuyDetailResultProps) => {
    const { providerName, providerLogoUrl, statusUrl } = useBuyDetailTrade();
    const { dispatch } = useServices(injectDispatch);
    const { title, description, button } = RESULT_MESSAGES[result];

    const leaveDetail = () => {
        dispatch(tradingThunks.clearQuotesAndParamsByTradingTypeThunk({ tradingType: 'buy' }));
        dispatch(
            leaveTradingFlowThunk({
                fallback: { routeName: 'wallet-trading-buy' },
            }),
        );
    };

    return (
        <DetailTerminalState
            artwork={
                result === 'success' ? (
                    <Illustration name="tradeSuccess" width={120} />
                ) : (
                    <Illustration name="tradeFailure" intent="critical" width={120} />
                )
            }
            title={<Translation id={title} />}
            description={<Translation id={description} />}
            action={
                <Button onClick={leaveDetail} size="large">
                    <Translation id={button} />
                </Button>
            }
        >
            {!!statusUrl && (
                <DetailTerminalDetails>
                    <DetailStatusLink
                        url={statusUrl}
                        providerName={providerName}
                        logoUrl={providerLogoUrl}
                    />
                </DetailTerminalDetails>
            )}
        </DetailTerminalState>
    );
};
