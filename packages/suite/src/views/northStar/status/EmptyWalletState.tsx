import { type ReactNode } from 'react';
import { useSelector } from 'react-redux';

import { Translation } from '@suite/intl';
import { selectIsRegionRestricted } from '@suite/regions';
import { gotoThunk } from '@suite/router';
import { Column, Paragraph } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { ArrowDownIcon, PlusIcon } from '@trezor/icons';
import { injectDispatch } from '@trezor/redux-utils';

import { EmptyAccountOption } from '../account/EmptyAccountOption';
import { SectionHeading } from '../common/SectionHeading';
import { northStarActions } from '../state/northStarSlice';

type EmptyWalletStateProps = {
    /** What stands at the right end of the heading, such as the button for a new account. */
    action?: ReactNode;
};

/**
 * Home of a wallet that holds nothing yet: what to do first, in place of an empty list.
 * Receiving leads; buying is offered where it is allowed.
 */
export const EmptyWalletState = ({ action }: EmptyWalletStateProps) => {
    const isRegionRestricted = useSelector(selectIsRegionRestricted);
    const { dispatch } = useServices(injectDispatch);

    return (
        <Column gap={12} alignItems="stretch" data-testid="@north-star/empty-wallet">
            <Column alignItems="stretch">
                <SectionHeading action={action}>
                    <Translation id="TR_NS_EMPTY_WALLET_TITLE" />
                </SectionHeading>
                <Paragraph typographyStyle="body-md" color="contentSecondary">
                    <Translation id="TR_NS_EMPTY_WALLET_TEXT" />
                </Paragraph>
            </Column>
            <Column gap={4} alignItems="stretch">
                <EmptyAccountOption
                    icon={ArrowDownIcon}
                    title={<Translation id="TR_NS_GUIDE_RECEIVE" />}
                    reason={<Translation id="TR_NS_GUIDE_RECEIVE_REASON" />}
                    onClick={() => dispatch(northStarActions.requestFlow({ kind: 'receive' }))}
                    data-testid="@north-star/empty-wallet/receive"
                />
                {!isRegionRestricted && (
                    <EmptyAccountOption
                        icon={PlusIcon}
                        title={<Translation id="TR_NS_BUY" />}
                        reason={<Translation id="TR_NS_GUIDE_BUY_REASON" />}
                        onClick={() =>
                            dispatch(
                                gotoThunk({
                                    routeName: 'wallet-trading-buy',
                                    preserveParams: false,
                                }),
                            )
                        }
                        data-testid="@north-star/empty-wallet/buy"
                    />
                )}
            </Column>
        </Column>
    );
};
