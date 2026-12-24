import { composeSellTradeFeeLevelsThunk } from './composeSellTradeFeeLevelsThunk';
import { handleSellRequestThunk } from './handleSellRequestThunk';
import { handleSellTradeThunk } from './handleSellTradeThunk';
import { selectSellQuoteThunk } from './selectSellQuoteThunk';
import { sendSellTransactionThunk } from './sendSellTransactionThunk';

export const sellThunks = {
    handleRequestThunk: handleSellRequestThunk,
    handleTradeThunk: handleSellTradeThunk,
    sendTransactionThunk: sendSellTransactionThunk,
    selectQuoteThunk: selectSellQuoteThunk,
    composeTradeFeeLevelsThunk: composeSellTradeFeeLevelsThunk,
};
