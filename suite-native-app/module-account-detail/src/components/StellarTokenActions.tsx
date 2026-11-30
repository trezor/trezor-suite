import { useSelector } from 'react-redux';

import { type TokenAddress } from '@suite-common/tokens';
import { type AccountsRootState, selectAccountNetworkType } from '@suite-common/wallet-core';
import { type AccountKey } from '@suite-common/wallet-types';
import { Box, Button } from '@suite-native/atoms';
import { Translation } from '@suite-native/intl';
import { type TokensRootState, selectAccountTokenBalance } from '@suite-native/tokens';
import { useStartStellarTokenDeactivation } from '@suite-native-app/module-stellar-token-management';

type StellarTokenActionsProps = {
    accountKey: AccountKey;
    tokenContract?: TokenAddress;
};

export const StellarTokenActions = ({ accountKey, tokenContract }: StellarTokenActionsProps) => {
    const { startDeactivation, isComposingFees } = useStartStellarTokenDeactivation();

    const networkType = useSelector((state: AccountsRootState) =>
        selectAccountNetworkType(state, accountKey),
    );
    const tokenBalance = useSelector((state: TokensRootState) =>
        selectAccountTokenBalance(state, accountKey, tokenContract),
    );

    if (networkType !== 'stellar' || !tokenContract) {
        return null;
    }

    return (
        <Box paddingHorizontal="sp16">
            <Button
                intent="neutral"
                priority="secondary"
                onPress={() => startDeactivation({ accountKey, tokenContract, tokenBalance })}
                isLoading={isComposingFees}
                isDisabled={isComposingFees}
                testID="@account-detail/deactivate-token-button"
            >
                <Translation id="moduleStellarToken.accountDetail.deactivateToken" />
            </Button>
        </Box>
    );
};
