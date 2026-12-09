import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useProfileAge } from '../hooks/useProfileAge'
import { isValidBirthDate, localToday, MIN_BIRTH_DATE } from '../lib/age'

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
      setError('Podaj prawidłową datę urodzenia — od 1900 roku do dziś.')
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
      className="m-auto w-[calc(100%-2rem)] max-w-md rounded-2xl border border-white/10 bg-slate-900 p-6 text-slate-100 backdrop:bg-slate-950/80 backdrop:backdrop-blur-sm"
    >
      <form onSubmit={submit} noValidate>
        <h2 id="age-prompt-title" className="text-xl font-semibold tracking-tight">
          Witaj w Playdex
        </h2>
        <p className="mt-2 text-sm text-slate-400">
          Podaj datę urodzenia, a pokażemy tylko gry odpowiednie dla Twojego wieku (według klasyfikacji ESRB). Pytamy
          tylko raz.
        </p>

        <label htmlFor="age-prompt-date" className="mt-5 block text-xs font-medium uppercase tracking-wide text-slate-400">
          Data urodzenia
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
          className="mt-1.5 w-full rounded-xl border border-white/10 bg-slate-950 px-3 py-2.5 text-sm text-slate-100 outline-none [color-scheme:dark] focus:border-white/30"
        />
        {error && (
          <p id="age-prompt-error" role="alert" className="mt-2 text-sm text-red-400">
            {error}
          </p>
        )}

        <div className="mt-6 flex flex-wrap items-center justify-end gap-3">
          <button
            type="button"
            onClick={() => setBirthDate(null)}
            className="rounded-full px-4 py-2 text-sm text-slate-400 hover:text-slate-200"
          >
            Pomiń
          </button>
          <button type="submit" className="rounded-full bg-white px-4 py-2 text-sm font-medium text-slate-950 hover:bg-slate-200">
            Zapisz
          </button>
        </div>
      </form>
    </dialog>
  )
}
