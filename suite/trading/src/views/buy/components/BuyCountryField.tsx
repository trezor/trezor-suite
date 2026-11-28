import { CountrySelect } from '../../../components/CountrySelect/CountrySelect';
import { useBuyFormActions } from '../hooks/useBuyFormActions';
import { useBuyFormSelector } from '../hooks/useBuyFormSelector';
import { selectBuyFormCountry } from '../state/buyFormSelectors';

export const BuyCountryField = () => {
    const country = useBuyFormSelector(selectBuyFormCountry);
    const { changeCountry } = useBuyFormActions();

    return <CountrySelect value={country} onChange={changeCountry} label="TR_TRADING_COUNTRY" />;
};
