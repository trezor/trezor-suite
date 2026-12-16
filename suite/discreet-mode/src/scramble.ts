// Only standalone glyphs belong in a settled mask. Exclude combining marks and numerals.
const GLAGOLITIC = 'ⰀⰁⰂⰃⰄⰅⰆⰇⰈⰉⰊⰋⰌⰍⰎⰏⰐⰑⰒⰓⰔⰕⰖⰗⰘⰙⰚⰛⰜⰝⰞⰟⰠⰡⰢⰣⰤⰥⰦⰧⰨⰩⰪⰫⰬⰭⰮ';
const LYCIAN = '𐊀𐊁𐊂𐊃𐊄𐊅𐊆𐊇𐊈𐊉𐊊𐊋𐊌𐊍𐊎𐊏𐊐𐊑𐊒𐊓𐊔𐊕𐊖𐊗𐊘𐊙𐊚𐊛𐊜';
const CARIAN = '𐊠𐊡𐊢𐊣𐊤𐊥𐊦𐊧𐊨𐊩𐊪𐊫𐊬𐊭𐊮𐊯𐊰𐊱𐊲𐊳𐊴𐊵𐊶𐊷𐊸𐊹𐊺𐊻𐊼𐊽𐊾𐊿𐋀𐋁𐋂𐋃𐋄𐋅𐋆𐋇𐋈𐋉𐋊𐋋𐋌𐋍𐋎𐋏𐋐';
const OLD_ITALIC = '𐌀𐌁𐌂𐌃𐌄𐌅𐌆𐌇𐌈𐌉𐌊𐌋𐌌𐌍𐌎𐌏𐌐𐌑𐌒𐌓𐌔𐌕𐌖𐌗𐌘𐌙𐌚𐌛𐌜𐌝𐌞𐌟𐌭𐌮𐌯';

const MASK_GLYPHS = Array.from(GLAGOLITIC + LYCIAN + CARIAN + OLD_ITALIC);
const DIGITS = Array.from('0123456789');

const SCRAMBLE_DURATION = 480;
export const FRAME_COUNT = 16;
const FRAME_DURATION = SCRAMBLE_DURATION / FRAME_COUNT;

const MIN_MASK_LENGTH = 3;
const MAX_MASK_LENGTH = 6;

const randomIndex = (length: number) => Math.floor(Math.random() * length);
const pickGlyph = (glyphs: string[]) => glyphs[randomIndex(glyphs.length)];

export const createMask = () => {
    const length = MIN_MASK_LENGTH + randomIndex(MAX_MASK_LENGTH - MIN_MASK_LENGTH + 1);

    return Array.from({ length }, () => pickGlyph(MASK_GLYPHS)).join('');
};

const SETTLE_FRAMES = 6;
const RESIZE_FRAMES = FRAME_COUNT - SETTLE_FRAMES;

// The target can be a short count or a localized amount longer than the animation itself.
export const createScramble = (source: string, target: string) => {
    const { length } = Array.from(source);
    const glyphs = Array.from(target);
    // Inside-out Fisher–Yates assigns settling frames in one pass.
    const settleAt: (number | undefined)[] = [];
    glyphs.forEach((_, index) => {
        const slot = randomIndex(index + 1);
        settleAt[index] = settleAt[slot];
        settleAt[slot] = FRAME_COUNT - Math.floor((index * SETTLE_FRAMES) / glyphs.length);
    });

    return (frame: number) => {
        const progress = Math.min(1, frame / RESIZE_FRAMES);
        const size = Math.round(length + (glyphs.length - length) * progress);
        let text = '';
        for (let index = 0; index < size; index++) {
            text +=
                frame >= (settleAt[index] ?? FRAME_COUNT)
                    ? glyphs[index]
                    : pickGlyph(Math.random() < 0.5 ? DIGITS : MASK_GLYPHS);
        }

        return text;
    };
};

type Direction = 'activate' | 'reveal' | 'hide';
type Listener = (frame: number) => void;

// All values share the toggle clock. Hovering starts a separate clock for just that wrapper.
export const createAnimation = (direction: Direction, isToggle = false) => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return null;

    const frames = new Map<Element, Listener>();
    const finish = new Set<() => void>();

    // Only global toggles can involve offscreen rows. Sample once, without forcing layout.
    const observer =
        isToggle && typeof IntersectionObserver !== 'undefined'
            ? new IntersectionObserver((entries, visibility) => {
                  for (const { target, isIntersecting } of entries) {
                      visibility.unobserve(target);
                      if (isIntersecting) continue;

                      frames.get(target)?.(FRAME_COUNT);
                      frames.delete(target);
                  }
              })
            : undefined;

    let timer: ReturnType<typeof setTimeout>;
    let started: number;

    const tick = (scheduled: number) => {
        const elapsed = performance.now() - started;
        const frame = Math.max(scheduled, Math.floor(elapsed / FRAME_DURATION));
        if (frame >= FRAME_COUNT) {
            finish.forEach(done => done());

            return;
        }

        timer = setTimeout(tick, (frame + 1) * FRAME_DURATION - elapsed, frame + 1);
        frames.forEach(render => render(frame));
    };

    const subscribe = (element: Element, render: Listener) => {
        frames.set(element, render);
        observer?.observe(element);

        return () => {
            frames.delete(element);
            observer?.unobserve(element);
        };
    };

    const onFinish = (done: () => void) => {
        if (!finish.size) {
            started = performance.now();
            timer = setTimeout(tick, FRAME_DURATION, 1);
        }
        finish.add(done);

        return () => {
            finish.delete(done);
            if (!finish.size) clearTimeout(timer);
        };
    };

    return { direction, subscribe, onFinish };
};

export type ScrambleAnimation = ReturnType<typeof createAnimation>;
type ToggleListener = (animation: ScrambleAnimation) => void;
const toggleListeners = new Set<ToggleListener>();

export const onToggle = (listener: ToggleListener) => {
    toggleListeners.add(listener);

    return () => {
        toggleListeners.delete(listener);
    };
};

// Only the two explicit desktop controls send this signal. Storage hydration never does.
export const animateToggle = (enabled: boolean) => {
    const animation = createAnimation(enabled ? 'activate' : 'reveal', true);
    toggleListeners.forEach(listener => listener(animation));
};
