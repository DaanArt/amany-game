import { expect, test } from 'vitest'
import { dialMatches, dragHourHand, dragMinuteHand, handAngles, placeMinuteHand, pointToAngle } from './clockGeometry'

test('half past three hour hand sits between 3 and 4', () => {
  expect(handAngles({ hour: 15, minute: 30 })).toEqual({ hour: 105, minute: 180 })
})

test('dragging minute hand forward past 12 increments hour', () => {
  expect(dragMinuteHand(3 * 60 + 55, 6, 5)).toBe(4 * 60)
})

test('dragging minute hand back past 12 decrements hour', () => {
  expect(dragMinuteHand(4 * 60, 330, 5)).toBe(3 * 60 + 55)
})

test('minute snaps to step', () => {
  expect(dragMinuteHand(0, 32, 5) % 60).toBe(5)
  expect(dragMinuteHand(0, 44, 1) % 60).toBe(7)
})

test('minute hand near 12 rounds to the full hour', () => {
  expect(dragMinuteHand(3 * 60 + 55, 358, 5)).toBe(4 * 60)
})

test('11:55 forward wraps to 12:00', () => {
  expect(dragMinuteHand(11 * 60 + 55, 0, 5)).toBe(0)
})

test('dragging hour hand keeps minutes', () => {
  expect(dragHourHand(3 * 60 + 30, 135)).toBe(4 * 60 + 30)
})

test('dialMatches ignores am/pm', () => {
  expect(dialMatches(3 * 60 + 15, { hour: 15, minute: 15 })).toBe(true)
  expect(dialMatches(3 * 60 + 15, { hour: 3, minute: 20 })).toBe(false)
})

test('pointToAngle is clockwise from 12 with y pointing down', () => {
  expect(pointToAngle(0, -1)).toBe(0)
  expect(pointToAngle(1, 0)).toBe(90)
  expect(pointToAngle(0, 1)).toBe(180)
  expect(pointToAngle(-1, 0)).toBe(270)
})

test('placing the minute hand by tapping keeps the hour', () => {
  expect(placeMinuteHand(10 * 60, 300, 5)).toBe(10 * 60 + 50)
  expect(placeMinuteHand(10 * 60 + 50, 60, 5)).toBe(10 * 60 + 10)
})
