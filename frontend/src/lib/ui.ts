/*
 * Shared class lists of the „Bento” look (#29), built on the design tokens in index.css.
 * One place for buttons, fields and tiles, so pages stay consistent and a change is made once.
 */

export const tile = 'rounded-tile bg-pd-surface p-6 sm:p-7'
export const tileTitle = 'm-0 text-base font-semibold text-pd-muted'

// Note: Tailwind does not let a later class in `className` override an earlier one of the same
// property, so sizes and colours are separate variants here instead of ad-hoc overrides in pages.
const primaryBase =
  'inline-flex items-center justify-center gap-2 rounded-full bg-pd-accent font-semibold text-pd-on-accent transition hover:brightness-110 disabled:cursor-default disabled:opacity-50 disabled:hover:brightness-100'
const secondaryBase =
  'inline-flex items-center justify-center gap-2 rounded-full bg-pd-raised font-medium text-pd-text transition hover:bg-pd-line disabled:cursor-default disabled:text-pd-muted disabled:hover:bg-pd-raised'

export const buttonPrimary = `${primaryBase} px-5 py-2.5 text-sm`
export const buttonPrimaryLarge = `${primaryBase} px-6 py-3 text-sm`
export const buttonSecondary = `${secondaryBase} px-4 py-2 text-sm`
export const buttonSecondaryLarge = `${secondaryBase} px-6 py-3 text-sm`

const linkBase = 'text-sm text-pd-muted underline-offset-4 hover:underline'
export const buttonLink = `${linkBase} hover:text-pd-text`
export const buttonDangerLink = `${linkBase} hover:text-rose-300`

export const fieldLabel = 'mb-1.5 block text-xs font-medium text-pd-muted'

const selectBase =
  'border bg-pd-raised py-2.5 text-sm text-pd-text outline-none transition focus:border-pd-accent disabled:text-pd-muted'

/** Full-width select for filter panels and forms. */
export const select = `${selectBase} w-full rounded-xl border-pd-line px-3`
export const selectInvalid = `${selectBase} w-full rounded-xl border-rose-400 px-3`

/** Pill-shaped select that sizes to its content (status pickers next to other controls). */
export const selectInline = `${selectBase} w-auto rounded-full border-pd-line px-4`

const textFieldBase =
  'w-full rounded-2xl border border-pd-line bg-pd-surface py-3 text-pd-text outline-none transition placeholder:text-pd-muted focus:border-pd-accent'
export const textField = `${textFieldBase} px-4`
/** Text field with room for an icon on the left. */
export const textFieldWithIcon = `${textFieldBase} pl-12 pr-4`

export const pill = 'rounded-full border border-pd-line px-3 py-1 text-sm text-pd-text transition hover:bg-pd-raised'

export const errorText = 'text-sm text-rose-300'
