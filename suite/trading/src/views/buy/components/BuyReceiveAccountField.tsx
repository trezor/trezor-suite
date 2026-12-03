import { useTranslation } from '@suite/intl';
import { type Account } from '@suite-common/wallet-types';

import { ReceiveAccountModal } from '../../../components/ReceiveAccountModal/ReceiveAccountModal';
import { ReceiveAccountPicker } from '../../../components/ReceiveAccountPicker/ReceiveAccountPicker';
import { useReceiveContext } from '../../../components/ReceiveContext/receiveContext';
import { ReceiveExternalAddressModal } from '../../../components/ReceiveExternalAddressModal/ReceiveExternalAddressModal';
import { ReceiveUtxoAddressModal } from '../../../components/ReceiveUtxoAddressModal/ReceiveUtxoAddressModal';
import { useBuyFormActions } from '../hooks/useBuyFormActions';
import { useBuyFormValue } from '../hooks/useBuyFormValue';
import {
    selectBuyFormAsset,
    selectBuyFormCanAddReceiveAccount,
    selectBuyFormCanUseExternalAddress,
    selectBuyFormCryptoId,
    selectBuyFormReceiveAccount,
    selectBuyFormReceiveAccounts,
    selectBuyFormReceiveAddress,
    selectBuyFormReceiveExtraField,
} from '../state/buyFormSelectors';
import { getBuyReceiveExtraFieldDescription } from '../utils/getBuyReceiveExtraFieldDescription';

export const BuyReceiveAccountField = () => {
    const asset = useBuyFormValue(selectBuyFormAsset);
    const cryptoId = useBuyFormValue(selectBuyFormCryptoId);
    const receiveAccount = useBuyFormValue(selectBuyFormReceiveAccount);
    const receiveAddress = useBuyFormValue(selectBuyFormReceiveAddress);
    const receiveExtraField = useBuyFormValue(selectBuyFormReceiveExtraField);
    const receiveAccounts = useBuyFormValue(selectBuyFormReceiveAccounts);
    const canAddReceiveAccount = useBuyFormValue(selectBuyFormCanAddReceiveAccount);
    const canUseExternalAddress = useBuyFormValue(selectBuyFormCanUseExternalAddress);

    const { changeReceiveAccount, changeReceiveAccountAddress, changeExternalReceiveAddress } =
        useBuyFormActions();
    const receiveContext = useReceiveContext();
    const { translationString } = useTranslation();

    if (!asset) {
        return null;
    }

    const handleSelectAccount = (account: Account) => changeReceiveAccount(account.key);

    return (
        <>
            <ReceiveAccountPicker
                account={receiveAccount}
                address={receiveAddress}
                onClick={() => receiveContext.open('accountModal')}
            />
            {receiveContext.activeModal === 'accountModal' && (
                <ReceiveAccountModal
                    accounts={receiveAccounts}
                    cryptoId={cryptoId}
                    canAddAccount={canAddReceiveAccount}
                    canUseExternalAddress={canUseExternalAddress}
                    onSelectAccount={handleSelectAccount}
                />
            )}
            {receiveContext.activeModal === 'customAddressModal' && (
                <ReceiveExternalAddressModal
                    cryptoId={cryptoId}
                    extraFieldDescription={getBuyReceiveExtraFieldDescription(
                        cryptoId,
                        translationString('DESTINATION_TAG'),
                    )}
                    defaultAddress={receiveAccount ? undefined : receiveAddress}
                    defaultExtraField={receiveExtraField}
                    onConfirm={changeExternalReceiveAddress}
                />
            )}
            {receiveContext.activeModal === 'utxoAddressModal' && receiveAccount && (
                <ReceiveUtxoAddressModal
                    account={receiveAccount}
                    onSelectAddress={address =>
                        changeReceiveAccountAddress({ accountKey: receiveAccount.key, address })
                    }
                />
            )}
        </>
    );
};
