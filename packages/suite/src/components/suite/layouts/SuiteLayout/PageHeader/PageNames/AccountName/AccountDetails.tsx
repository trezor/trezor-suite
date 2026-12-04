import { useEffect, useMemo, useRef } from 'react';

import { motion, useAnimation } from 'framer-motion';
import styled from 'styled-components';

import { AccountTypeBadge, useAccountLabel } from '@suite/account';
import { useTranslation } from '@suite/intl';
import { AccountKeyExposureIcon, useAccountKeyExposure } from '@suite/key-exposure';
import { Labeling } from '@suite/labeling';
import { selectRouteName } from '@suite/router';
import { useDisplayBaseCurrency } from '@suite-common/wallet-core';
import { type Account } from '@suite-common/wallet-types';
import { isUtxoBased } from '@suite-common/wallet-utils';
import { Column, H2, Row, Text, motionEasing } from '@trezor/components';
import { TokenIcon } from '@trezor/product-components';

import { AmountUnitSwitchWrapper } from '#src/components/suite/AmountUnitSwitchWrapper';
import { BaseCurrencyValue } from '#src/components/suite/BaseCurrencyValue';
import { FormattedCryptoAmount } from '#src/components/suite/FormattedCryptoAmount';
import { useSelector } from '#src/hooks/suite/useSelector';
import { useIsContentBelowBreakpoint } from '#src/support/suite/ContentFlex';

import { AccountAddress } from './AccountAddress';
import { AccountFreshAddress } from './AccountFreshAddress';

const DetailsContainer = styled(motion.div)`
    -webkit-app-region: no-drag;
    overflow: hidden;
`;

type AccountDetailsProps = {
    selectedAccount: Account;
    isBalanceShown: boolean;
    isAddressShown?: boolean;
};

export const AccountDetails = ({
    selectedAccount,
    isBalanceShown,
    isAddressShown = false,
}: AccountDetailsProps) => {
    const hasMountedRef = useRef(false);
    const controls = useAnimation();
    const { defaultLabel, label } = useAccountLabel({ account: selectedAccount });

    const isContentBelowBreakpoint = useIsContentBelowBreakpoint();
    const { translationString } = useTranslation();
    // The send form reads its draft only on mount, so opening it again from its own page would
    // change nothing.
    const isOnSendForm = useSelector(selectRouteName) === 'wallet-send';
    const hasKeyExposure = useAccountKeyExposure(selectedAccount) !== null;

    const {
        symbol,
        key,
        path,
        descriptor,
        accountType,
        formattedBalance,
        deviceState,
        networkType,
    } = selectedAccount;
    const { shallDisplayBaseCurrency } = useDisplayBaseCurrency(symbol);
    const isCompact = isBalanceShown || isAddressShown;

    const getTypographyStyle = () => {
        if (isCompact) {
            return 'body-md-strong';
        } else if (isContentBelowBreakpoint) {
            return 'headline-sm';
        }

        return 'headline-md';
    };

    const accountNameElement = useMemo(
        () => (
            <Labeling
                key={`account-label-${key}`}
                payload={{
                    type: 'accountLabel',
                    entityKey: key,
                    defaultValue: path,
                }}
                deviceStaticSessionId={deviceState}
                defaultValue={defaultLabel}
                rightAddon={
                    <AccountTypeBadge
                        accountType={accountType}
                        path={path}
                        networkType={networkType}
                        size={isCompact ? 'small' : 'medium'}
                    />
                }
                gap={8}
                placeholder={translationString('TR_LABELING_ACCOUNT_LABEL')}
            >
                {label}
            </Labeling>
        ),
        [
            key,
            path,
            label,
            deviceState,
            defaultLabel,
            accountType,
            networkType,
            isCompact,
            translationString,
        ],
    );

    useEffect(() => {
        if (!hasMountedRef.current) {
            hasMountedRef.current = true;

            return;
        }

        controls.start({
            y: isBalanceShown ? ['100%', '0%'] : ['-100%', '0%'],
            opacity: [0, 1],
            transition: { duration: 0.3, ease: motionEasing.enter },
        });
    }, [controls, isBalanceShown]);

    return (
        <DetailsContainer initial={false} animate={controls}>
            <Row gap={4} overflow="hidden">
                <TokenIcon size={40} networkSymbol={symbol} />
                <Column
                    overflow="hidden"
                    // To accommodate the labeling component
                    padding={8}
                >
                    {hasKeyExposure ? (
                        <Row gap={8} minWidth={0}>
                            <H2 typographyStyle={getTypographyStyle()}>{accountNameElement}</H2>
                            <AccountKeyExposureIcon
                                account={selectedAccount}
                                isActionable={!isOnSendForm}
                            />
                        </Row>
                    ) : (
                        <H2 typographyStyle={getTypographyStyle()}>{accountNameElement}</H2>
                    )}
                    {isAddressShown &&
                        (isUtxoBased(selectedAccount) ? (
                            <AccountFreshAddress account={selectedAccount} />
                        ) : (
                            <AccountAddress value={descriptor} />
                        ))}
                    {isBalanceShown && (
                        <Text
                            intent="neutral"
                            priority="secondary"
                            typographyStyle="body-xs"
                            as="div"
                        >
                            <Row gap={4}>
                                <AmountUnitSwitchWrapper symbol={symbol}>
                                    <FormattedCryptoAmount
                                        data-testid="@wallet/account/crypto-balance"
                                        value={formattedBalance}
                                        networkSymbol={symbol}
                                    />
                                </AmountUnitSwitchWrapper>
                                {shallDisplayBaseCurrency && (
                                    <span data-testid="@wallet/account/fiat-amount">
                                        <BaseCurrencyValue
                                            amount={formattedBalance}
                                            symbol={symbol}
                                            showApproximationIndicator
                                        />
                                    </span>
                                )}
                            </Row>
                        </Text>
                    )}
                </Column>
            </Row>
        </DetailsContainer>
    );
};
