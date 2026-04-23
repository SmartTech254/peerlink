import { useEffect, useMemo, useState } from 'react'
import { Input } from '../ui/Input'
import { Label } from '../ui/Label'

function dateStrFromLocal(d: Date) {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

function to24h(hour12: number, ap: 'AM' | 'PM') {
  if (ap === 'AM') return hour12 === 12 ? 0 : hour12
  return hour12 === 12 ? 12 : hour12 + 12
}

export function buildLocalIso(dateStr: string, hour12: number, minute: number, ap: 'AM' | 'PM') {
  if (!dateStr) return ''
  const [ys, ms, ds] = dateStr.split('-')
  const y = Number(ys)
  const mo = Number(ms) - 1
  const d = Number(ds)
  if (Number.isNaN(y) || Number.isNaN(mo) || Number.isNaN(d)) return ''
  const h = to24h(hour12, ap)
  const dt = new Date(y, mo, d, h, minute, 0, 0)
  if (Number.isNaN(dt.getTime())) return ''
  return dt.toISOString()
}

function fromIsoLocal(iso: string | undefined) {
  if (!iso) {
    return { date: '', hour: 9, minute: 0, ap: 'AM' as const }
  }
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) {
    return { date: '', hour: 9, minute: 0, ap: 'AM' as const }
  }
  const h = d.getHours()
  return {
    date: dateStrFromLocal(d),
    hour: h % 12 === 0 ? 12 : h % 12,
    minute: d.getMinutes(),
    ap: h < 12 ? ('AM' as const) : ('PM' as const),
  }
}

const HOURS = [12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11] as const

type Props = {
  id?: string
  valueIso: string
  onChangeIso: (iso: string) => void
  required?: boolean
}

/**
 * Date + 12h time with AM/PM. Stores UTC ISO via local calendar fields.
 */
export function SessionDateTimeFields({ id = 'session-when', valueIso, onChangeIso, required }: Props) {
  const init = useMemo(() => fromIsoLocal(valueIso), [valueIso])
  const [date, setDate] = useState(init.date)
  const [hour, setHour] = useState(init.hour)
  const [minute, setMinute] = useState(init.minute)
  const [ap, setAp] = useState<'AM' | 'PM'>(init.ap)

  useEffect(() => {
    const n = fromIsoLocal(valueIso)
    setDate(n.date)
    setHour(n.hour)
    setMinute(n.minute)
    setAp(n.ap)
  }, [valueIso])

  function emitNext(next: { date: string; hour: number; minute: number; ap: 'AM' | 'PM' }) {
    const iso = buildLocalIso(next.date, next.hour, next.minute, next.ap)
    onChangeIso(iso)
  }

  return (
    <div className="space-y-2">
      <div className="space-y-1">
        <Label htmlFor={`${id}-date`}>Date</Label>
        <Input
          id={`${id}-date`}
          type="date"
          value={date}
          required={required}
          onChange={(e) => {
            const v = e.target.value
            setDate(v)
            emitNext({ date: v, hour, minute, ap })
          }}
        />
      </div>
      <div className="space-y-1">
        <span className="text-sm font-medium text-slate-800">Time</span>
        <div className="flex flex-wrap items-end gap-2">
          <div className="min-w-0 flex-1">
            <label className="sr-only" htmlFor={`${id}-h`}>
              Hour
            </label>
            <select
              id={`${id}-h`}
              className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 shadow-sm ring-brand-200 focus:border-brand-500 focus:outline-none focus:ring-2"
              value={hour}
              onChange={(e) => {
                const h = Number(e.target.value)
                setHour(h)
                emitNext({ date, hour: h, minute, ap })
              }}
            >
              {HOURS.map((h) => (
                <option key={h} value={h}>
                  {h}
                </option>
              ))}
            </select>
          </div>
          <div className="w-20">
            <label className="sr-only" htmlFor={`${id}-m`}>
              Minute
            </label>
            <select
              id={`${id}-m`}
              className="h-10 w-full rounded-xl border border-slate-200 bg-white px-2 text-sm text-slate-900 shadow-sm focus:border-brand-500 focus:outline-none focus:ring-2"
              value={minute}
              onChange={(e) => {
                const m = Number(e.target.value)
                setMinute(m)
                emitNext({ date, hour, minute: m, ap })
              }}
            >
              {Array.from({ length: 60 }, (_, i) => (
                <option key={i} value={i}>
                  {String(i).padStart(2, '0')}
                </option>
              ))}
            </select>
          </div>
          <div className="min-w-[4.5rem]">
            <label className="sr-only" htmlFor={`${id}-ap`}>
              AM or PM
            </label>
            <select
              id={`${id}-ap`}
              className="h-10 w-full rounded-xl border border-slate-200 bg-white px-2 text-sm text-slate-900 shadow-sm focus:border-brand-500 focus:outline-none focus:ring-2"
              value={ap}
              onChange={(e) => {
                const v = e.target.value as 'AM' | 'PM'
                setAp(v)
                emitNext({ date, hour, minute, ap: v })
              }}
            >
              <option value="AM">AM</option>
              <option value="PM">PM</option>
            </select>
          </div>
        </div>
        <p className="text-xs text-slate-500">
          Times use your device timezone. Preview:{' '}
          {date
            ? (() => {
                const iso = buildLocalIso(date, hour, minute, ap)
                return iso
                  ? new Date(iso).toLocaleString(undefined, {
                      weekday: 'short',
                      month: 'short',
                      day: 'numeric',
                      hour: 'numeric',
                      minute: '2-digit',
                    })
                  : '—'
              })()
            : '—'}
        </p>
      </div>
    </div>
  )
}

export { dateStrFromLocal, fromIsoLocal }
