import { confirmBuyTradeThunk } from './confirmBuyTradeThunk';
import { handleBuyRequestThunk } from './handleBuyRequestThunk';
import { selectBuyQuoteThunk } from './selectBuyQuoteThunk';

export const buyThunks = {
    handleRequestThunk: handleBuyRequestThunk,
    selectQuoteThunk: selectBuyQuoteThunk,
    confirmTradeThunk: confirmBuyTradeThunk,
};
