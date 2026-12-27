import { useEffect, useRef, useState } from 'react'
import { dateDay, dateShort, daysBetween } from '../domain/format'
import type { Point } from '../domain/progress'

function ticks(min: number, max: number) {
  const span = max - min || Math.max(1, Math.abs(max) * 0.2)
  const raw = span / 3
  const pow = 10 ** Math.floor(Math.log10(raw))
  const step = [1, 2, 2.5, 5, 10].map((m) => m * pow).find((s) => s >= raw)!
  const from = Math.floor((min - (max === min ? step : 0)) / step) * step
  const out: number[] = []
  for (let v = Math.max(0, from); out.length < 8; v += step) {
    out.push(Math.round(v * 100) / 100)
    if (v >= max) break
  }
  return out
}

const H = 220
const PAD = { top: 12, right: 12, bottom: 28, left: 44 }

export function Chart({ points, title, format }: { points: Point[]; title: string; format: (v: number) => string }) {
  const ref = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(358)
  const [picked, setPicked] = useState<number | null>(null)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const watch = new ResizeObserver(() => setWidth(el.clientWidth))
    watch.observe(el)
    return () => watch.disconnect()
  }, [])
  useEffect(() => setPicked(null), [points])

  const first = points[0]!
  const last = points.at(-1)!
  const values = points.map((p) => p.value)
  const ys = ticks(Math.min(...values), Math.max(...values))
  const [low, high] = [ys[0]!, ys.at(-1)!]
  const days = daysBetween(first.date, last.date) || 1
  const w = width - PAD.left - PAD.right
  const x = (p: Point) => PAD.left + (points.length === 1 ? w / 2 : (daysBetween(first.date, p.date) / days) * w)
  const y = (v: number) => PAD.top + (1 - (v - low) / (high - low || 1)) * (H - PAD.top - PAD.bottom)
  const index = Math.min(picked ?? points.length - 1, points.length - 1)
  const current = points[index]!
  const pick = (clientX: number) => {
    const left = clientX - ref.current!.getBoundingClientRect().left
    setPicked(points.reduce((best, p, i) => (Math.abs(x(p) - left) < Math.abs(x(points[best]!) - left) ? i : best), 0))
  }

  return (
    <figure className="chart">
      <figcaption aria-live="polite"><span className="muted">{dateShort(current.date)}</span><strong>{format(current.value)}</strong></figcaption>
      <div
        ref={ref} className="plot" role="slider" tabIndex={0} aria-label={`${title}. Kies een training met de pijltjestoetsen.`}
        aria-valuemin={1} aria-valuemax={points.length} aria-valuenow={index + 1} aria-valuetext={`${dateShort(current.date)}: ${format(current.value)}`}
        onPointerDown={(e) => pick(e.clientX)} onPointerMove={(e) => { if (e.pointerType === 'mouse' || e.buttons) pick(e.clientX) }}
        onKeyDown={(e) => {
          const move = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1 }[e.key]
          if (move === undefined) return
          e.preventDefault()
          setPicked(Math.max(0, Math.min(points.length - 1, index + move)))
        }}
      >
        <svg width={width} height={H} aria-hidden="true">
          {ys.map((v) => (
            <g key={v}><line className="grid" x1={PAD.left} x2={width - PAD.right} y1={y(v)} y2={y(v)} /><text x={PAD.left - 8} y={y(v) + 5} textAnchor="end">{String(v).replace('.', ',')}</text></g>
          ))}
          <text x={PAD.left} y={H - 6}>{dateDay(first.date)}</text>
          {points.length > 1 && <text x={width - PAD.right} y={H - 6} textAnchor="end">{dateDay(last.date)}</text>}
          <line className="cursor" x1={x(current)} x2={x(current)} y1={PAD.top} y2={H - PAD.bottom} />
          <polyline points={points.map((p) => `${x(p)},${y(p.value)}`).join(' ')} />
          {points.length <= 24 && points.map((p, i) => <circle key={i} cx={x(p)} cy={y(p.value)} r={4} />)}
          <circle className="picked" cx={x(current)} cy={y(current.value)} r={7} />
        </svg>
      </div>
    </figure>
  )
}
