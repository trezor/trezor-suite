import { type ReactNode, useEffect } from 'react';
import { useIntl } from 'react-intl';
import { useSelector } from 'react-redux';

import { Translation, type TranslationKey } from '@suite/intl';
import { selectSelectedDevice, selectSelectedDeviceLabelOrName } from '@suite-common/device';
import {
    VOUCHER_WAITING_PERIOD_DAYS_CARD,
    VOUCHER_WAITING_PERIOD_DAYS_OTHER,
    fetchReferralAccountThunk,
    fetchReferralProgramThunk,
    selectDisplayedReferralProgram,
    selectDoesReferralExistOnlyForOtherWallets,
    selectIsReferralWalletDescriptorAvailable,
    selectReferralAnnualRewardLimit,
    selectReferralProgramRequest,
    selectReferralWallet,
    selectReferralWalletRequestState,
} from '@suite-common/refer-a-friend';
import {
    Box,
    Card,
    Collapsible,
    Column,
    Paragraph,
    Row,
    StepList,
    Text,
    TextButton,
    Tooltip,
} from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { CaretDownIcon, CaretUpDownIcon } from '@trezor/icons';
import { injectDispatch } from '@trezor/redux-utils';
import {
    LeaveProgramModal,
    PageHeader,
    ReferralDisconnected,
    ReferralError,
    ReferralInvitation,
    ReferralJoinedContent,
    ReferralLoading,
    ReferralOtherWalletBanner,
    ReferralUnavailable,
    selectIsReferAFriendDisabledByMessageSystem,
    useLayout,
    useModal,
    useReferralActions,
} from '@trezor/suite';

const referralSteps: { title: TranslationKey; description: TranslationKey }[] = [
    { title: 'TR_REFERRAL_GET_LINK', description: 'TR_REFERRAL_GET_LINK_DESCRIPTION' },
    { title: 'TR_REFERRAL_INVITE_FRIENDS', description: 'TR_REFERRAL_INVITE_FRIENDS_DESCRIPTION' },
    { title: 'TR_REFERRAL_SPEND_REWARDS', description: 'TR_REFERRAL_SPEND_REWARDS_DESCRIPTION' },
];

type ReferralFAQ = {
    id: string;
    question: ReactNode;
    answer: ReactNode;
    visibility: 'before' | 'after' | 'both';
};

export const ReferAFriendPage = () => {
    const device = useSelector(selectSelectedDevice);
    const deviceId = device?.id ?? undefined;
    const programRequest = useSelector(selectReferralProgramRequest);
    // The cached program is displayed only for a joined wallet.
    const displayedProgram = useSelector(selectDisplayedReferralProgram);
    const annualRewardLimit = useSelector(selectReferralAnnualRewardLimit);
    const isReferralWalletDescriptorAvailable = useSelector(
        selectIsReferralWalletDescriptorAvailable,
    );
    const isReferralDisabledByMessageSystem = useSelector(
        selectIsReferAFriendDisabledByMessageSystem,
    );
    const isReferralAvailable =
        isReferralWalletDescriptorAvailable && !isReferralDisabledByMessageSystem;

    const wallet = useSelector(selectReferralWallet);
    const requestState = useSelector(selectReferralWalletRequestState);
    const deviceName = useSelector(selectSelectedDeviceLabelOrName);
    const doesReferralAccountExistOnlyForOtherWalletDescriptors = useSelector(
        selectDoesReferralExistOnlyForOtherWallets,
    );

    const leaveModal = useModal();
    const { dispatch } = useServices(injectDispatch);
    const { formatNumber } = useIntl();
    const { join, leave } = useReferralActions();

    const isDeviceConnected = !!device?.connected;
    const account = wallet?.account ?? null;
    const isJoined = account !== null;
    // Leaving needs the key, without it the device has to derive it.
    const isLeaveDisabled = requestState.status === 'keyMissing' && !isDeviceConnected;
    const closeLeaveModal = leaveModal.closeModal;

    useLayout('Refer-A-Friend', <PageHeader />);

    useEffect(() => {
        if (isReferralAvailable) {
            dispatch(fetchReferralProgramThunk());
        }
    }, [isReferralAvailable, dispatch]);

    useEffect(() => {
        if (isReferralAvailable && deviceId !== undefined) {
            dispatch(fetchReferralAccountThunk({ deviceId }));
        }
    }, [isReferralAvailable, deviceId, dispatch]);

    useEffect(() => {
        if (!isReferralAvailable || !isJoined) {
            closeLeaveModal();
        }
    }, [isReferralAvailable, isJoined, closeLeaveModal]);

    if (isReferralDisabledByMessageSystem) {
        return <ReferralUnavailable description="TR_REFERRAL_UNAVAILABLE" />;
    }

    // All referral data belong to the standard wallet, without it there is nothing to show.
    if (!isReferralWalletDescriptorAvailable) {
        return <ReferralUnavailable description="TR_REFERRAL_DISCOVER_STANDARD_WALLET" />;
    }

    if (displayedProgram === null && programRequest.status === 'error') {
        return (
            <Column width="100%" maxWidth={760} margin={{ horizontal: 'auto' }}>
                <ReferralError
                    title="TR_REFERRAL_ERROR_PROGRAM"
                    onRetry={() => dispatch(fetchReferralProgramThunk())}
                />
            </Column>
        );
    }

    // annualRewardLimit is guaranteed to be defined if the program is valid, see fetchReferralProgramThunk.
    if (displayedProgram === null || annualRewardLimit === null) {
        return <ReferralLoading />;
    }

    if (!isJoined && !isDeviceConnected) {
        return (
            <Column width="100%" data-testid="@referral/page">
                <ReferralDisconnected />
            </Column>
        );
    }

    const { fiatCurrency, rewardAmount, minimumOrderAmount, friendDiscountPercentage, termsUrl } =
        displayedProgram;
    const annualReferralLimit = account?.redemptionLimit ?? displayedProgram.redemptionLimit;
    const translationValues = {
        rewardAmount: formatNumber(rewardAmount, {
            style: 'currency',
            currency: fiatCurrency,
            maximumFractionDigits: 0,
        }),
        minimumOrderAmount: formatNumber(minimumOrderAmount, {
            style: 'currency',
            currency: fiatCurrency,
            maximumFractionDigits: 0,
        }),
        annualRewardLimit: formatNumber(annualRewardLimit, {
            style: 'currency',
            currency: fiatCurrency,
            maximumFractionDigits: 0,
        }),
    };
    const referralFAQs: ReferralFAQ[] = [
        {
            id: 'program',
            question: <Translation id="TR_REFERRAL_FAQ_PROGRAM" />,
            answer: (
                <Translation
                    id="TR_REFERRAL_FAQ_PROGRAM_ANSWER"
                    values={{
                        minimumOrderAmount: translationValues.minimumOrderAmount,
                        friendDiscountPercentage,
                        rewardAmount: translationValues.rewardAmount,
                    }}
                />
            ),
            visibility: 'both',
        },
        {
            id: 'join',
            question: <Translation id="TR_REFERRAL_FAQ_JOIN" />,
            answer: <Translation id="TR_REFERRAL_FAQ_JOIN_ANSWER" />,
            visibility: 'before',
        },
        {
            id: 'share',
            question: <Translation id="TR_REFERRAL_FAQ_SHARE" />,
            answer: <Translation id="TR_REFERRAL_FAQ_SHARE_ANSWER" />,
            visibility: 'both',
        },
        {
            id: 'limit',
            question: <Translation id="TR_REFERRAL_FAQ_LIMIT" />,
            answer: (
                <Translation
                    id="TR_REFERRAL_FAQ_LIMIT_ANSWER"
                    values={{
                        annualReferralLimit,
                        annualRewardLimit: translationValues.annualRewardLimit,
                        friendDiscountPercentage,
                    }}
                />
            ),
            visibility: 'both',
        },
        {
            id: 'pending',
            question: <Translation id="TR_REFERRAL_FAQ_PENDING" />,
            answer: (
                <Translation
                    id="TR_REFERRAL_FAQ_PENDING_ANSWER"
                    values={{
                        cardWaitingPeriodDays: VOUCHER_WAITING_PERIOD_DAYS_CARD,
                        otherWaitingPeriodDays: VOUCHER_WAITING_PERIOD_DAYS_OTHER,
                    }}
                />
            ),
            visibility: 'both',
        },
        {
            id: 'redeem',
            question: (
                <Translation
                    id="TR_REFERRAL_FAQ_REDEEM"
                    values={{ rewardAmount: translationValues.rewardAmount }}
                />
            ),
            answer: <Translation id="TR_REFERRAL_FAQ_REDEEM_ANSWER" />,
            visibility: 'both',
        },
        {
            id: 'combine',
            question: (
                <Translation id="TR_REFERRAL_FAQ_COMBINE" values={{ friendDiscountPercentage }} />
            ),
            answer: <Translation id="TR_REFERRAL_FAQ_COMBINE_ANSWER" />,
            visibility: 'both',
        },
        {
            id: 'support',
            question: <Translation id="TR_REFERRAL_FAQ_SUPPORT" />,
            answer: <Translation id="TR_REFERRAL_FAQ_SUPPORT_ANSWER" />,
            visibility: 'both',
        },
        {
            id: 'old-program',
            question: <Translation id="TR_REFERRAL_FAQ_OLD_PROGRAM" />,
            answer: <Translation id="TR_REFERRAL_FAQ_OLD_PROGRAM_ANSWER" />,
            visibility: 'both',
        },
        {
            id: 'leave',
            question: <Translation id="TR_REFERRAL_FAQ_LEAVE" />,
            answer: (
                <Translation
                    id="TR_REFERRAL_FAQ_LEAVE_ANSWER"
                    values={{
                        leaveProgram: chunks => (
                            <Tooltip
                                content={
                                    isLeaveDisabled && (
                                        <Translation
                                            id="TR_REFERRAL_LEAVE_CONNECT_DEVICE"
                                            values={{ deviceName }}
                                        />
                                    )
                                }
                            >
                                <TextButton
                                    isUnderlined
                                    intent="neutral"
                                    size="small"
                                    isDisabled={isLeaveDisabled}
                                    data-testid="@referral/leave"
                                    onClick={leaveModal.openModal}
                                >
                                    {chunks}
                                </TextButton>
                            </Tooltip>
                        ),
                    }}
                />
            ),
            visibility: 'after',
        },
    ];
    const faqItems = referralFAQs.filter(
        faq => faq.visibility === 'both' || faq.visibility === (isJoined ? 'after' : 'before'),
    );

    return (
        <Column
            width="100%"
            maxWidth={760}
            margin={{ horizontal: 'auto' }}
            gap={24}
            data-testid="@referral/page"
        >
            {isJoined && deviceId !== undefined ? (
                <ReferralJoinedContent
                    deviceId={deviceId}
                    account={account}
                    program={displayedProgram}
                    annualRewardLimit={annualRewardLimit}
                />
            ) : (
                <>
                    <ReferralInvitation
                        rewardAmount={translationValues.rewardAmount}
                        minimumOrderAmount={translationValues.minimumOrderAmount}
                        friendDiscountPercentage={friendDiscountPercentage}
                        termsUrl={termsUrl}
                        isJoining={requestState.pendingAction === 'join'}
                        onJoin={join}
                    />
                    {doesReferralAccountExistOnlyForOtherWalletDescriptors && (
                        <ReferralOtherWalletBanner />
                    )}
                </>
            )}
            <Card type="sunken" paddingType="none">
                <Collapsible
                    key={isJoined ? 'joined' : 'not-joined'}
                    defaultIsOpen={!isJoined}
                    data-testid="@referral/how-it-works"
                    gap={8}
                >
                    <Column>
                        <Collapsible.Toggle>
                            <Row
                                gap={8}
                                padding={{ horizontal: 20, vertical: 12 }}
                                justifyContent="space-between"
                            >
                                <Text typographyStyle="body-md">
                                    <Translation id="TR_REFERRAL_HOW_IT_WORKS" />
                                </Text>
                                <Collapsible.ToggleIcon icon={CaretUpDownIcon} size={20} />
                            </Row>
                        </Collapsible.Toggle>
                        <Collapsible.Content>
                            <Box padding={{ bottom: 20, horizontal: 20 }}>
                                <StepList
                                    isOrdered
                                    bulletSize="large"
                                    bulletGap={24}
                                    titleGap={0}
                                    gap={16}
                                    lineWidth={1}
                                >
                                    {referralSteps.map(({ title, description }) => (
                                        <StepList.Item
                                            key={title}
                                            title={
                                                <Text typographyStyle="body-md-strong">
                                                    <Translation id={title} />
                                                </Text>
                                            }
                                        >
                                            <Paragraph
                                                typographyStyle="body-sm"
                                                intent="neutral"
                                                priority="secondary"
                                            >
                                                <Translation
                                                    id={description}
                                                    values={translationValues}
                                                />
                                            </Paragraph>
                                        </StepList.Item>
                                    ))}
                                </StepList>
                            </Box>
                        </Collapsible.Content>
                    </Column>
                </Collapsible>
            </Card>
            <Card type="sunken" paddingType="none">
                <Collapsible
                    key={isJoined ? 'joined' : 'not-joined'}
                    defaultIsOpen={!isJoined}
                    data-testid="@referral/faq"
                >
                    <Collapsible.Toggle>
                        <Row
                            gap={8}
                            justifyContent="space-between"
                            padding={{ vertical: 12, horizontal: 20 }}
                        >
                            <Text typographyStyle="body-md">
                                <Translation id="TR_REFERRAL_FAQ_TITLE" />
                            </Text>
                            <Collapsible.ToggleIcon icon={CaretUpDownIcon} size={20} />
                        </Row>
                    </Collapsible.Toggle>
                    <Collapsible.Content>
                        <Column hasDivider dividerColor="surfaceBorderSunken">
                            {faqItems.map(({ id, question, answer }) => (
                                <Collapsible key={id}>
                                    <Column>
                                        <Collapsible.Toggle>
                                            <Row
                                                padding={{ vertical: 16, horizontal: 20 }}
                                                gap={8}
                                                justifyContent="space-between"
                                            >
                                                <Text typographyStyle="body-sm">{question}</Text>
                                                <Collapsible.ToggleIcon
                                                    icon={CaretDownIcon}
                                                    size={20}
                                                />
                                            </Row>
                                        </Collapsible.Toggle>
                                        <Collapsible.Content>
                                            <Paragraph
                                                typographyStyle="body-sm"
                                                intent="neutral"
                                                priority="secondary"
                                                padding={{ bottom: 16, horizontal: 20 }}
                                            >
                                                {answer}
                                            </Paragraph>
                                        </Collapsible.Content>
                                    </Column>
                                </Collapsible>
                            ))}
                        </Column>
                    </Collapsible.Content>
                </Collapsible>
            </Card>
            {leaveModal.open && (
                <LeaveProgramModal
                    onCancel={leaveModal.closeModal}
                    onConfirm={() => {
                        leaveModal.closeModal();
                        leave();
                    }}
                />
            )}
        </Column>
    );
};
