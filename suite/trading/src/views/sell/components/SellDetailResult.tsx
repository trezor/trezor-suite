import { Translation, type TranslationKey } from '@suite/intl';
import { tradingThunks } from '@suite-common/trading';
import { Button, Illustration } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import { SellDetailTxId } from './SellDetailTxId';
import { DetailStatusLink } from '../../../components/Detail/DetailStatusLink';
import { DetailTerminalDetails } from '../../../components/Detail/DetailTerminalDetails';
import { DetailTerminalState } from '../../../components/Detail/DetailTerminalState';
import { DetailTxIdRow } from '../../../components/Detail/DetailTxIdRow';
import { leaveTradingFlowThunk } from '../../../tradingFlow/tradingFlowThunks';
import { useSellDetailTrade } from '../hooks/useSellDetailTrade';
import { type SellDetailStatusStep } from '../utils/sellDetailUtils';

type SellDetailResultType = Extract<SellDetailStatusStep, 'success' | 'error'>;

type SellDetailResultMessages = {
    title: TranslationKey;
    description: TranslationKey;
    button: TranslationKey;
};

const RESULT_MESSAGES: Record<SellDetailResultType, SellDetailResultMessages> = {
    success: {
        title: 'TR_SELL_DETAIL_COMPLETE_TITLE',
        description: 'TR_SELL_DETAIL_COMPLETE_TEXT',
        button: 'TR_SELL_DETAIL_COMPLETE_BUTTON',
    },
    error: {
        title: 'TR_SELL_DETAIL_FAILED_TITLE',
        description: 'TR_SELL_DETAIL_FAILED_TEXT',
        button: 'TR_SELL_DETAIL_FAILED_BUTTON',
    },
};

type SellDetailResultProps = {
    result: SellDetailResultType;
};

export const SellDetailResult = ({ result }: SellDetailResultProps) => {
    const { txId, providerName, providerLogoUrl, statusUrl } = useSellDetailTrade();
    const { dispatch } = useServices(injectDispatch);
    const { title, description, button } = RESULT_MESSAGES[result];

    const leaveDetail = () => {
        dispatch(tradingThunks.clearQuotesAndParamsByTradingTypeThunk({ tradingType: 'sell' }));
        dispatch(
            leaveTradingFlowThunk({
                fallback: { routeName: 'wallet-trading-sell' },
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
            {(!!txId || !!statusUrl) && (
                <DetailTerminalDetails>
                    {!!txId && (
                        <DetailTxIdRow>
                            <SellDetailTxId value={txId} />
                        </DetailTxIdRow>
                    )}
                    {!!statusUrl && (
                        <DetailStatusLink
                            url={statusUrl}
                            providerName={providerName}
                            logoUrl={providerLogoUrl}
                        />
                    )}
                </DetailTerminalDetails>
            )}
        </DetailTerminalState>
    );
};
