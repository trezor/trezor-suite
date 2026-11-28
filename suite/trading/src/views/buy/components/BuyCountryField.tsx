import { CountrySelect } from '../../../components/CountrySelect/CountrySelect';
import { useBuyFormActions } from '../hooks/useBuyFormActions';
import { useBuyFormValue } from '../hooks/useBuyFormValue';
import { selectBuyFormCountry } from '../state/buyFormSelectors';

export const BuyCountryField = () => {
    const country = useBuyFormValue(selectBuyFormCountry);
    const { changeCountry } = useBuyFormActions();

    return <CountrySelect value={country} onChange={changeCountry} label="TR_TRADING_COUNTRY" />;
};
