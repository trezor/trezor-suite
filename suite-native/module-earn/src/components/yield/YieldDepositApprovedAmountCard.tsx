import { toTokenAddress } from '@suite-common/tokens';
import { Card, HStack, PressableOpacity, Text } from '@suite-native/atoms';
import { CompactTokenAmountFormatter, asDecimalTokenAmount } from '@suite-native/formatters';
import { Icon } from '@suite-native/icons';
import { Translation, useTranslate } from '@suite-native/intl';
import { TokenIcon } from '@suite-native/tokens';
import { type NetworkSymbol } from '@trezor/network-module-types';

type YieldDepositApprovedAmountCardProps = {
    actionType?: 'edit' | 'revoke';
    approvedAmount: string | null;
    isApprovedAmountUnlimited: boolean;
    networkSymbol: NetworkSymbol;
    onActionPress?: () => void;
    tokenContract: string;
};

export const YieldDepositApprovedAmountCard = ({
    actionType,
    approvedAmount,
    isApprovedAmountUnlimited,
    networkSymbol,
    onActionPress,
    tokenContract,
}: YieldDepositApprovedAmountCardProps) => {
    const { translate } = useTranslate();

    return (
        <Card>
            <HStack alignItems="center" justifyContent="space-between">
                <Text variant="body-sm">
                    <Translation id="earn.yieldDepositFlowScreen.approvedAmount" />
                </Text>
                <HStack alignItems="center" spacing="sp8">
                    <TokenIcon
                        networkSymbol={networkSymbol}
                        contractAddress={tokenContract}
                        size={20}
                    />
                    {isApprovedAmountUnlimited ? (
                        <Text variant="body-sm-strong" numberOfLines={1}>
                            <Translation id="earn.yieldDepositFlowScreen.approvalLimitSheet.unlimited.title" />
                        </Text>
                    ) : null}
                    {!isApprovedAmountUnlimited && approvedAmount ? (
                        <CompactTokenAmountFormatter
                            networkSymbol={networkSymbol}
                            contractAddress={toTokenAddress(tokenContract)}
                            value={asDecimalTokenAmount(approvedAmount)}
                            variant="body-sm-strong"
                            color="contentPrimary"
                            numberOfLines={1}
                        />
                    ) : null}
                    {actionType !== undefined && onActionPress !== undefined && (
                        <PressableOpacity
                            accessibilityRole="button"
                            accessibilityLabel={translate(
                                actionType === 'edit'
                                    ? 'earn.yieldDepositFlowScreen.alerts.approvalTooLow.primaryButton'
                                    : 'earn.yieldDepositFlowScreen.revokeApproval',
                            )}
                            onPress={onActionPress}
                        >
                            <Icon
                                name={actionType === 'edit' ? 'pencilSimple' : 'x'}
                                size="mediumLarge"
                                color="contentPrimary"
                            />
                        </PressableOpacity>
                    )}
                </HStack>
            </HStack>
        </Card>
    );
};
