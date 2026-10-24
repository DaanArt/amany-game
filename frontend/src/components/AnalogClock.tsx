import rough from 'roughjs'
import { useMemo, type ReactNode, type SVGProps } from 'react'
import type { Time } from '../time/dutchTime'
import { handAngles } from '../time/clockGeometry'

const CENTER = 100
const generator = rough.generator()

/** The sketchy face is drawn once; a fixed seed keeps it from jittering. */
function useFacePaths() {
  return useMemo(() => {
    const face = generator.circle(CENTER, CENTER, 184, {
      seed: 7,
      roughness: 1.4,
      stroke: 'var(--ink)',
      strokeWidth: 3,
      fill: '#ffffff',
      fillStyle: 'solid',
    })
    return generator.toPaths(face)
  }, [])
}

function polar(angle: number, radius: number) {
  const rad = (angle * Math.PI) / 180
  return { x: CENTER + radius * Math.sin(rad), y: CENTER - radius * Math.cos(rad) }
}

type Props = { time: Time; size?: number; children?: ReactNode } & Omit<SVGProps<SVGSVGElement>, 'children'>

export function AnalogClock({ time, size = 240, children, ...svgProps }: Props) {
  const facePaths = useFacePaths()
  const angles = handAngles(time)
  const hourTip = polar(angles.hour, 46)
  const minuteTip = polar(angles.minute, 74)

  return (
    <svg viewBox="0 0 200 200" width={size} height={size} className="analog-clock" role="img" {...svgProps}>
      {facePaths.map((p, i) => (
        <path key={i} d={p.d} stroke={p.stroke} strokeWidth={p.strokeWidth} fill={p.fill ?? 'none'} />
      ))}
      {Array.from({ length: 60 }, (_, m) => {
        const outer = polar(m * 6, 86)
        const inner = polar(m * 6, m % 5 === 0 ? 79 : 83)
        return (
          <line
            key={m}
            x1={inner.x}
            y1={inner.y}
            x2={outer.x}
            y2={outer.y}
            stroke="var(--ink)"
            strokeWidth={m % 5 === 0 ? 2.5 : 1}
            strokeLinecap="round"
          />
        )
      })}
      {Array.from({ length: 12 }, (_, i) => {
        const n = i + 1
        const p = polar(n * 30, 66)
        return (
          <text key={n} x={p.x} y={p.y} className="clock-number" textAnchor="middle" dominantBaseline="central">
            {n}
          </text>
        )
      })}
      <line
        x1={CENTER}
        y1={CENTER}
        x2={minuteTip.x}
        y2={minuteTip.y}
        stroke="var(--minute-hand)"
        strokeWidth={4}
        strokeLinecap="round"
      />
      <line
        x1={CENTER}
        y1={CENTER}
        x2={hourTip.x}
        y2={hourTip.y}
        stroke="var(--hour-hand)"
        strokeWidth={8}
        strokeLinecap="round"
      />
      <circle cx={CENTER} cy={CENTER} r={5} fill="var(--ink)" />
      {children}
    </svg>
  )
}
