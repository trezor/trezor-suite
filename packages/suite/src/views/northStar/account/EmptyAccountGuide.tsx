import { useSelector } from 'react-redux';

import { Translation } from '@suite/intl';
import { selectIsRegionRestricted } from '@suite/regions';
import { gotoThunk } from '@suite/router';
import { Column, Paragraph } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { ArrowDownIcon, ArrowsLeftRightIcon, PlusIcon } from '@trezor/icons';
import { injectDispatch } from '@trezor/redux-utils';

import { EmptyAccountOption } from './EmptyAccountOption';
import {
    type MultichainAccountsRootState,
    selectMultichainAccountById,
    selectMultichainAccounts,
} from '../multichainAccounts/multichainAccountSelectors';
import { type MultichainAccountId } from '../multichainAccounts/multichainAccountTypes';
import { northStarActions } from '../state/northStarSlice';

type EmptyAccountGuideProps = {
    multichainAccountId: MultichainAccountId;
};

/**
 * What to do with an account that holds nothing yet. Receiving comes first; moving is offered
 * only when another account has something to move; buying comes last and is never the lead.
 */
export const EmptyAccountGuide = ({ multichainAccountId }: EmptyAccountGuideProps) => {
    const account = useSelector((state: MultichainAccountsRootState) =>
        selectMultichainAccountById(state, multichainAccountId),
    );
    const hasFundedAccount = useSelector((state: MultichainAccountsRootState) =>
        selectMultichainAccounts(state).some(
            other => other.id !== multichainAccountId && other.assets.length > 0,
        ),
    );
    const isRegionRestricted = useSelector(selectIsRegionRestricted);
    const { dispatch } = useServices(injectDispatch);

    if (account === undefined) {
        return null;
    }

    return (
        <Column gap={12} alignItems="stretch" data-testid="@north-star/empty-account-guide">
            <Paragraph typographyStyle="body-md" color="contentSecondary">
                <Translation id="TR_NS_EMPTY_ACCOUNT" values={{ name: account.name }} />
            </Paragraph>
            <Column gap={4} alignItems="stretch">
                <EmptyAccountOption
                    icon={ArrowDownIcon}
                    title={<Translation id="TR_NS_GUIDE_RECEIVE" />}
                    reason={<Translation id="TR_NS_GUIDE_RECEIVE_REASON" />}
                    onClick={() =>
                        dispatch(
                            northStarActions.requestFlow({ kind: 'receive', multichainAccountId }),
                        )
                    }
                    data-testid="@north-star/empty-account-guide/receive"
                />
                {hasFundedAccount && (
                    <EmptyAccountOption
                        icon={ArrowsLeftRightIcon}
                        title={<Translation id="TR_NS_GUIDE_MOVE" />}
                        reason={<Translation id="TR_NS_GUIDE_MOVE_REASON" />}
                        onClick={() =>
                            dispatch(
                                northStarActions.requestMove({ toAccountId: multichainAccountId }),
                            )
                        }
                        data-testid="@north-star/empty-account-guide/move"
                    />
                )}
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
                        data-testid="@north-star/empty-account-guide/buy"
                    />
                )}
            </Column>
        </Column>
    );
};
