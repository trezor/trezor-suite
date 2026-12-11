import { type GuardedQuery, getQueriesState } from './getQueriesState';

const mockQuery = (query: Partial<GuardedQuery> = {}): GuardedQuery => ({
    data: undefined,
    isError: false,
    isFetching: false,
    refetch: jest.fn(),
    ...query,
});

const loadedQuery = () => mockQuery({ data: 'data' });
const loadingQuery = () => mockQuery({ isFetching: true });
const failedQuery = () => mockQuery({ isError: true });

describe('getQueriesState', () => {
    it('succeeds once every query has data', () => {
        expect(getQueriesState([loadedQuery(), loadedQuery()]).status).toBe('success');
    });

    it('succeeds when a refetch of loaded data failed', () => {
        expect(getQueriesState([mockQuery({ data: 'data', isError: true })]).status).toBe(
            'success',
        );
    });

    it('is pending while a query loads for the first time', () => {
        expect(getQueriesState([loadedQuery(), loadingQuery()]).status).toBe('pending');
    });

    it('is pending while another query loads, even when one failed', () => {
        expect(getQueriesState([failedQuery(), loadingQuery()]).status).toBe('pending');
    });

    it('is pending while a failed query retries', () => {
        expect(getQueriesState([mockQuery({ isError: true, isFetching: true })]).status).toBe(
            'pending',
        );
    });

    it('is pending while a query has not started', () => {
        expect(getQueriesState([mockQuery()]).status).toBe('pending');
    });

    it('is an error once a query without data failed', () => {
        expect(getQueriesState([loadedQuery(), failedQuery()]).status).toBe('error');
    });

    it('refetches only the queries without data on retry', () => {
        const loaded = loadedQuery();
        const failed = failedQuery();

        getQueriesState([loaded, failed]).retry();

        expect(loaded.refetch).not.toHaveBeenCalled();
        expect(failed.refetch).toHaveBeenCalledTimes(1);
    });
});
