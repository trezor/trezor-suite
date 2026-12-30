import { useState } from 'react';
import { useSharedValue } from 'react-native-reanimated';

import { type TokenInfoBranded } from '@suite-common/tokens';
import { type Account } from '@suite-common/wallet-types';
import { AccountsListTokenItem } from '@suite-native/accounts';
import { AccordionContent, AnimatedChevron, PressableOpacity, Text } from '@suite-native/atoms';
import { TokenYieldRateBadge } from '@suite-native/earn';
import { Translation } from '@suite-native/intl';
import { prepareNativeStyle, useNativeStyles } from '@trezor/styles-native';

import { type OnSelectAsset } from './types';

type ZeroBalanceTokensSectionProps = {
    tokens: TokenInfoBranded[];
    account: Account;
    onSelect: OnSelectAsset;
};

const headerStyle = prepareNativeStyle<{ isOpen: boolean }>((utils, { isOpen }) => ({
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: utils.spacings.sp20,
    paddingVertical: utils.spacings.sp18,
    backgroundColor: utils.colors.surfaceFillRaised,
    borderTopWidth: utils.borders.widths.small,
    borderTopColor: utils.colors.borderNeutral,
    borderBottomLeftRadius: isOpen ? 0 : utils.borders.radii.r16,
    borderBottomRightRadius: isOpen ? 0 : utils.borders.radii.r16,
}));

export const ZeroBalanceTokensSection = ({
    tokens,
    account,
    onSelect,
}: ZeroBalanceTokensSectionProps) => {
    const { applyStyle } = useNativeStyles();

    const [isOpen, setIsOpen] = useState(false);
    const isExpanded = useSharedValue(false);

    const handleToggle = () => {
        const newValue = !isOpen;
        setIsOpen(newValue);
        isExpanded.value = newValue;
    };

    return (
        <>
            <PressableOpacity onPress={handleToggle} style={applyStyle(headerStyle, { isOpen })}>
                <Text variant="body-sm">
                    <Translation id="moduleAccountManagement.accountOverviewScreen.zeroBalanceSection.title" />
                </Text>
                <AnimatedChevron isExpanded={isExpanded} size="small" color="contentPrimary" />
            </PressableOpacity>
            <AccordionContent isOpened={isExpanded}>
                {tokens.map((token, index) => (
                    <AccountsListTokenItem
                        key={token.contract}
                        token={token}
                        account={account}
                        hasBackground
                        isFirst={false}
                        isLast={index === tokens.length - 1}
                        showFiatValue={false}
                        badges={
                            <TokenYieldRateBadge
                                account={account}
                                token={token}
                                variant="inactive"
                            />
                        }
                        onSelectAccount={() =>
                            onSelect({ tokenContract: token.contract, tokenSymbol: token.symbol })
                        }
                    />
                ))}
            </AccordionContent>
        </>
    );
};
