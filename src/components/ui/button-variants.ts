import { cva } from 'class-variance-authority';

/**
 * The classes of the button, apart from `button.tsx` because that file is a client module (it reads `FormHeldContext`, DEF-205) and a server component that only needs the
 * classes (a link drawn as a button) must be able to call this without importing a client module.
 *
 * Looks of the one button (UX spec section 7.2): 44 px high, 16 px side padding, 14 / 600, four variants. The base
 * sets `border-transparent`; a variant that has a border sets its own colour after it and `cn` keeps the later one
 * (QLT-01). `size="icon"` is the 44 px square, `size="icon-row"` the 36 px square for dense table rows.
 *
 * Pending first open (UX spec 7.3.1 rule 11, AQP-188): an enabled button with `aria-busy` keeps its pressed look held, keyed to the
 * attribute so it shows before React has run (the early tap, DEF-013). `enabled:` leaves a `loading` button (disabled) alone.
 *
 * Pressed (UX spec section 7.3.1, DEF-008, DEF-010): `active:` sets a fill, the text colour and the inset
 * `shadow-pressed` for mouse, finger and pen. Primary and danger use the darker `-pressed` colours, because the step
 * from rest to the hover colour was too small to see on a phone. Pressed shows on the first frame
 * (`active:transition-none`) and fades out over 200 ms on release (`duration-200 ease-out`). Button text is not
 * selectable (`select-none`). It is never inside the "can hover" media query that Tailwind puts around `hover:`, because a
 * phone has no hover and the pressed look is then the only sign that a tap registered. Tailwind emits `active:` after
 * `hover:`, so a button that is hovered and pressed shows pressed. `disabled:active:` puts the disabled look back, so a
 * disabled or loading button shows nothing under a pointer.
 */
export const buttonVariants = cva(
  'inline-flex items-center justify-center gap-s-2 rounded-md border border-transparent text-body font-semibold leading-none whitespace-nowrap no-underline select-none transition-colors duration-200 ease-out active:transition-none cursor-pointer disabled:cursor-not-allowed disabled:border-border disabled:bg-surface-2 disabled:text-ink-3 disabled:hover:bg-surface-2 disabled:hover:text-ink-3 disabled:active:bg-surface-2 disabled:active:text-ink-3 disabled:active:shadow-none',
  {
    variants: {
      variant: {
        primary: 'bg-primary text-on-fill hover:bg-primary-hover hover:text-on-fill active:bg-primary-pressed active:text-on-fill active:shadow-pressed enabled:aria-busy:bg-primary-pressed enabled:aria-busy:text-on-fill enabled:aria-busy:shadow-pressed enabled:aria-busy:transition-none',
        secondary: 'border-border-strong bg-surface text-ink hover:bg-surface-2 hover:text-ink active:bg-border active:text-ink active:shadow-pressed enabled:aria-busy:bg-border enabled:aria-busy:text-ink enabled:aria-busy:shadow-pressed enabled:aria-busy:transition-none',
        ghost: 'bg-transparent text-primary-ink hover:bg-primary-soft hover:text-primary-ink active:bg-primary-line active:text-ink active:shadow-pressed enabled:aria-busy:bg-primary-line enabled:aria-busy:text-ink enabled:aria-busy:shadow-pressed enabled:aria-busy:transition-none',
        danger: 'bg-danger text-on-fill hover:bg-danger-ink hover:text-on-fill active:bg-danger-pressed active:text-on-fill active:shadow-pressed enabled:aria-busy:bg-danger-pressed enabled:aria-busy:text-on-fill enabled:aria-busy:shadow-pressed enabled:aria-busy:transition-none',
      },
      size: {
        default: 'h-(--control-h) px-s-4',
        icon: 'h-(--control-h) w-(--control-h) px-0',
        'icon-row': 'h-(--control-h-row) w-(--control-h-row) px-0',
      },
    },
    defaultVariants: { variant: 'primary', size: 'default' },
  },
);
