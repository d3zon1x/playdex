import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useProfileAge } from '../hooks/useProfileAge'
import { isValidBirthDate, localToday, MIN_BIRTH_DATE } from '../lib/age'
import { buttonLink, buttonPrimary, errorText, fieldLabel } from '../lib/ui'

/**
 * Asks for the visitor's birth date once, on their first visit. The answer (or a skip) is kept in
 * localStorage, so the dialog does not come back.
 */
export function AgePrompt() {
  const { answered, setBirthDate } = useProfileAge()
  const dialogRef = useRef<HTMLDialogElement>(null)
  const [value, setValue] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [today] = useState(() => localToday())

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    if (!answered && !dialog.open) dialog.showModal()
    if (answered && dialog.open) dialog.close()
  }, [answered])

  if (answered) return null

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!isValidBirthDate(value)) {
      setError('Enter a valid birth date, from 1900 up to today.')
      return
    }
    setBirthDate(value)
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="age-prompt-title"
      // Escape would close the dialog without an answer; keep it open until the visitor picks one.
      onCancel={(event) => event.preventDefault()}
      // Browsers may still force-close it on repeated Escape presses: reopen until answered.
      onClose={(event) => event.currentTarget.showModal()}
      className="m-auto w-[calc(100%-2rem)] max-w-md rounded-tile border-0 bg-pd-surface p-7 font-display text-pd-text backdrop:bg-pd-bg/85 backdrop:backdrop-blur-sm"
    >
      <form onSubmit={submit} noValidate>
        <span aria-hidden="true" className="mb-4 block size-9 rounded-xl bg-pd-accent" />
        <h2 id="age-prompt-title" className="m-0 text-2xl font-bold tracking-tight">
          Welcome to Playdex
        </h2>
        <p className="mt-2 text-sm text-pd-muted">
          Enter your birth date and we will only show games that suit your age (based on the ESRB rating). We ask
          only once.
        </p>

        <label htmlFor="age-prompt-date" className={`mt-5 ${fieldLabel}`}>
          Birth date
        </label>
        <input
          id="age-prompt-date"
          type="date"
          required
          autoFocus
          min={MIN_BIRTH_DATE}
          max={today}
          value={value}
          onChange={(event) => {
            setValue(event.target.value)
            setError(null)
          }}
          aria-invalid={error != null}
          aria-describedby={error ? 'age-prompt-error' : undefined}
          className="w-full rounded-xl border border-pd-line bg-pd-raised px-3 py-2.5 text-sm text-pd-text outline-none focus:border-pd-accent"
        />
        {error && (
          <p id="age-prompt-error" role="alert" className={`mt-2 ${errorText}`}>
            {error}
          </p>
        )}

        <div className="mt-6 flex flex-wrap items-center justify-end gap-3">
          <button
            type="button"
            onClick={() => setBirthDate(null)}
            className={`px-2 py-2 ${buttonLink}`}
          >
            Skip
          </button>
          <button type="submit" className={buttonPrimary}>
            Save
          </button>
        </div>
      </form>
    </dialog>
  )
}
