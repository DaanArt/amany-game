import { fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, expect, test, vi } from 'vitest'
import { SettableClock } from './SettableClock'

beforeEach(() => {
  Element.prototype.setPointerCapture = vi.fn()
  Element.prototype.getBoundingClientRect = () => ({ left: 0, top: 0, width: 200, height: 200 }) as DOMRect
})

test('touching the outer ring moves the minute hand', () => {
  const onChange = vi.fn()
  render(<SettableClock step={5} value={3 * 60} onChange={onChange} />)
  fireEvent.pointerDown(screen.getByLabelText('Zet de wijzers'), { clientX: 190, clientY: 100, pointerId: 1 })
  expect(onChange).toHaveBeenLastCalledWith(3 * 60 + 15)
})

test('touching near the centre moves the hour hand', () => {
  const onChange = vi.fn()
  render(<SettableClock step={5} value={3 * 60} onChange={onChange} />)
  fireEvent.pointerDown(screen.getByLabelText('Zet de wijzers'), { clientX: 100, clientY: 140, pointerId: 1 })
  expect(onChange).toHaveBeenLastCalledWith(6 * 60)
})

test('tapping the 10 at ten oclock sets 10:50, not 9:50', () => {
  const onChange = vi.fn()
  render(<SettableClock step={5} value={10 * 60} onChange={onChange} />)
  // The "10" mark sits at 300 degrees; 90px out from the centre is the minute zone.
  fireEvent.pointerDown(screen.getByLabelText('Zet de wijzers'), { clientX: 100 - 78, clientY: 100 - 45, pointerId: 1 })
  expect(onChange).toHaveBeenLastCalledWith(10 * 60 + 50)
})
