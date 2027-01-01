import { createMockDeps } from '@trezor/dependency-injection';
import { ok } from '@trezor/type-utils';

import { type CheckStorageByOwnerIdResult } from '../../owner/createCheckStorageByOwnerIdFetch';
import { type EnsureOwnerHasAllocatedQuotaDeps } from '../../owner/createEnsureOwnerHasAllocatedQuota';
import { createAllocateOwnerQuotaMock } from '../../owner/mocks/createAllocateOwnerQuotaMock';
import { createCheckStorageByOwnerIdFetchMock } from '../../owner/mocks/createCheckStorageByOwnerIdFetchMock';
import { DEFAULT_ACCOUNT_SIZE_QUOTA } from '../../quotaManagerQuotaSize';

type CreateEnsureOwnerHasAllocatedQuotaDepsMockParams = {
    checkStorageByOwnerIdResponses: CheckStorageByOwnerIdResult[];
    patch?: Partial<EnsureOwnerHasAllocatedQuotaDeps>;
};
export const createEnsureOwnerHasAllocatedQuotaDepsMock = ({
    checkStorageByOwnerIdResponses,
    patch = {},
}: CreateEnsureOwnerHasAllocatedQuotaDepsMockParams) =>
    createMockDeps<EnsureOwnerHasAllocatedQuotaDeps>({
        allocateOwnerQuota: createAllocateOwnerQuotaMock([
            ok({ status: 'Allocated', allocatedBytes: DEFAULT_ACCOUNT_SIZE_QUOTA }),
        ]),
        checkStorageByOwnerIdFetch: createCheckStorageByOwnerIdFetchMock(
            checkStorageByOwnerIdResponses,
        ),
        dispatch: jest.fn(),
        ...patch,
    });
