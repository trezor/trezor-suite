const name = 'requestLogin';

export default [
    {
        name,
        submitButton: 'Login',
        fields: [
            {
                name: 'challengeHidden',
                type: 'input-long',
                value: '0123456789abcdef',
            },
            {
                name: 'challengeVisual',
                type: 'input-long',
                value: 'Login to',
            },
        ],
    },
];
