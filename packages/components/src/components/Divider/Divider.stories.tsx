import { type Meta, type StoryObj } from '@storybook/react';
import styled from 'styled-components';

import { colorVariants } from '@trezor/theme';

import {
    Divider as DividerComponent,
    type DividerProps,
    allowedDividerFrameProps,
} from './Divider';
import { getFramePropsStory } from '../../utils/frameProps';

const Container = styled.div<Pick<DividerProps, 'orientation'>>`
    width: 200px;
    height: 200px;
    display: flex;
    flex-direction: ${({ orientation }) => (orientation === 'horizontal' ? 'column' : 'row')};
`;

const meta: Meta<typeof DividerComponent> = {
    title: 'Divider',
    component: DividerComponent,
};
export default meta;

export const Divider: StoryObj<typeof DividerComponent> = {
    render: props => (
        <Container orientation={props.orientation}>
            <DividerComponent {...props} />
        </Container>
    ),
    args: {
        orientation: 'horizontal',
        color: undefined,
        ...getFramePropsStory(allowedDividerFrameProps).args,
    },
    argTypes: {
        orientation: {
            control: {
                type: 'select',
            },
            options: ['horizontal', 'vertical'],
        },
        strokeWidth: {
            type: 'number',
        },
        color: {
            control: {
                type: 'select',
            },
            options: Object.keys(colorVariants.standard),
        },
        ...getFramePropsStory(allowedDividerFrameProps).argTypes,
    },
};
