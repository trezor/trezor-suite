export function getReferAFriendEnabledJsonContent(messageId: string): string {
    const languages = ['en', 'cs', 'es', 'de', 'fr', 'pt'];

    const content = {
        conditions: [{ environment: { desktop: '*', mobile: '*', web: '*' } }],
        message: {
            id: messageId,
            priority: 100,
            dismissible: false,
            variant: 'info',
            category: 'feature',
            content: Object.fromEntries(languages.map(lang => [lang, 'Placeholder'])),
            feature: [{ domain: 'referAFriend', flag: true }],
        },
    };

    return JSON.stringify(content, null, 2);
}
