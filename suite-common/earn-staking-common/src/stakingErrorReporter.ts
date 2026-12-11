export type StakingErrorReportContext = {
    /** Searchable, non-sensitive labels: an error code, a kind, a source. Never a value of the account. */
    tags: Record<string, string>;
};

/**
 * Where a product reports what it cannot handle itself, as the Tron vote's txid report failing
 * or a pushed txid differing from the signed one. The apps back it with their Sentry client.
 * @serviceContract
 */
export type StakingErrorReporter = {
    captureMessage: (message: string, context: StakingErrorReportContext) => void;
    captureException: (error: Error, context: StakingErrorReportContext) => void;
};

export type StakingErrorReporterDep = {
    errorReporter: StakingErrorReporter;
};
