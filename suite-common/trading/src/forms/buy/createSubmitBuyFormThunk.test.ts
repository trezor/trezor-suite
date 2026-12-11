import { type AccountKey } from '@suite-common/wallet-types';
import { createMockDeps } from '@trezor/dependency-injection';

import { type BuyFormSelectorState, selectBuyFormReceiveExtraField } from './buyFormSelectors';
import { type SubmitBuyFormThunkDeps, createSubmitBuyFormThunk } from './createSubmitBuyFormThunk';
import { mockTradingQueryClient } from '../../../mocks/mockTradingQueryClient';
import { tradingBuyActions } from '../../reducers/buyReducer';

jest.mock('./buyFormSelectors', () => ({
    selectBuyFormReceiveExtraField: jest.fn(),
}));

const receiveAccountKey = 'xrp-account-key' as AccountKey;
const receiveAddress = 'rReceiveAddress';

const runSubmit = async (isSubmittable: boolean) => {
    const deps = createMockDeps<SubmitBuyFormThunkDeps<BuyFormSelectorState>>({
        selectBuyFormIsSubmittable: () => isSubmittable,
        selectBuyFormReceiveAccountKey: () => receiveAccountKey,
        selectBuyFormReceiveAddress: () => receiveAddress,
    });
    const dispatch = jest.fn();
    const getState = jest.fn<BuyFormSelectorState, []>();

    await createSubmitBuyFormThunk(deps)()(dispatch, getState, {
        services: { queryClient: mockTradingQueryClient() },
    });

    return dispatch;
};

beforeEach(() => {
    jest.mocked(selectBuyFormReceiveExtraField).mockReturnValue('123');
});

afterEach(() => {
    jest.clearAllMocks();
});

it('saves the receive account, its address and the extra field', async () => {
    const dispatch = await runSubmit(true);

    expect(dispatch).toHaveBeenCalledWith(
        tradingBuyActions.setReceiveAccountKey(receiveAccountKey),
    );
    expect(dispatch).toHaveBeenCalledWith(tradingBuyActions.setReceiveAddress(receiveAddress));
    expect(dispatch).toHaveBeenCalledWith(tradingBuyActions.setExtraField('123'));
});

it('saves nothing when the form is not submittable', async () => {
    const dispatch = await runSubmit(false);

    expect(dispatch).not.toHaveBeenCalledWith(
        tradingBuyActions.setReceiveAccountKey(receiveAccountKey),
    );
    expect(dispatch).not.toHaveBeenCalledWith(tradingBuyActions.setReceiveAddress(receiveAddress));
});
