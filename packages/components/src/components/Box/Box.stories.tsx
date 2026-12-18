import { type Meta, type StoryObj } from '@storybook/react';

import { borderWidthValues, colorVariants } from '@trezor/theme';

import { Box as BoxComponent, allowedBoxFrameProps } from './Box';
import { getFramePropsStory } from '../../utils/frameProps';

const meta: Meta<typeof BoxComponent> = {
    title: 'Box',
    component: BoxComponent,
};
export default meta;

export const Box: StoryObj<typeof BoxComponent> = {
    render: props => (
        <BoxComponent {...props}>
            <p>
                Quos delectus veritatis est doloribus dolor. Odit fugit omnis magni ipsam quia rem
                aut. Et alias sint non. Consequuntur dignissimos veritatis debitis corporis esse.
                Quaerat voluptatem unde aut. Iusto laborum omnis quis amet atque. Sint culpa
                delectus non soluta temporibus saepe. Sequi saepe corrupti aliquam ut sit assumenda
                aspernatur consequuntur. Ut est ullam iusto facilis voluptatibus. Sit est cum quos.
            </p>
        </BoxComponent>
    ),
    args: {
        ...getFramePropsStory(allowedBoxFrameProps).args,
        width: '300px',
        height: '300px',
        backgroundColor: undefined,
        backgroundColorOnHover: undefined,
        backgroundColorOnPress: undefined,
        borderColor: undefined,
        borderOffset: undefined,
    },
    argTypes: {
        backgroundColor: {
            control: {
                type: 'select',
            },
            options: Object.keys(colorVariants.standard),
        },
        backgroundColorOnHover: {
            control: {
                type: 'select',
            },
            options: Object.keys(colorVariants.standard),
        },
        backgroundColorOnPress: {
            control: {
                type: 'select',
            },
            options: Object.keys(colorVariants.standard),
        },
        borderColor: {
            control: {
                type: 'select',
            },
            options: Object.keys(colorVariants.standard),
        },
        borderWidth: {
            control: 'select',
            options: ['undefined', ...borderWidthValues],
        },
        borderOffset: {
            control: 'number',
        },
        ...getFramePropsStory(allowedBoxFrameProps).argTypes,
    },
};
