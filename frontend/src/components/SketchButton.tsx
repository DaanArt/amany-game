import type { ButtonHTMLAttributes } from 'react'

type Props = ButtonHTMLAttributes<HTMLButtonElement> & { color?: string; big?: boolean }

/** A chunky button with a wobbly hand-drawn outline. */
export function SketchButton({ color, big = false, className = '', style, ...props }: Props) {
  return (
    <button
      className={`sketch-button ${big ? 'big' : ''} ${className}`}
      style={{ ...(color ? { background: color } : {}), ...style }}
      {...props}
    />
  )
}
