import { Translation } from '@suite/intl';
import { type Account } from '@suite-common/wallet-types';
import { Button, Tooltip } from '@trezor/components';

import { useStandaloneWrappedNative } from '#src/components/earn/yield/common/useStandaloneWrappedNative';

type WrapNativeTokenButtonProps = {
    account: Account;
};

export const WrapNativeTokenButton = ({ account }: WrapNativeTokenButtonProps) => {
    const { isAvailable, isDisabled, disabledContent, start, firmwareModal } =
        useStandaloneWrappedNative({
            networkSymbol: account.symbol,
            from: 'account-tradebox',
        });

    if (!isAvailable) {
        return null;
    }

    return (
        <>
            {firmwareModal}
            <Tooltip content={disabledContent} isActive={isDisabled}>
                <Button
                    intent="explore"
                    size="small"
                    isDisabled={isDisabled}
                    onClick={event => {
                        event.stopPropagation();
                        start(account);
                    }}
                    data-testid="@trading/menu/wrap-native-token"
                >
                    <Translation id="TR_WRAP_NATIVE_TOKEN" />
                </Button>
            </Tooltip>
        </>
    );
};
