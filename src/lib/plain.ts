import type { Observation, RejectionReason } from '@/types/observatory'

const rejected: Record<RejectionReason, string> = {
  cloud: 'Cloud or a bright sky hid the star for too much of the night, so there was nothing I could measure properly.',
  floor: 'The star came out too faint in these pictures to time. Below a certain brightness, noise starts to look like a planet, so I stop before trying.',
  partial: 'The telescope caught only part of the crossing. Without the star before, during and after, I can\u2019t pin down the middle.',
  'no transit': 'I found no crossing in this night\u2019s pictures.',
  saturated: 'There was too much light. The star or the sky overloaded the camera, and an overloaded pixel can\u2019t show a small dip.',
  'no comparison': 'There was no steady star nearby to compare with, and without one I can\u2019t tell a planet from a passing haze.',
  'qc fail': 'I did run the measurement, but the dip was too weak or too messy to believe, so I threw it out.',
}

const minutes = (n: number) => {
  const text = Math.abs(n).toFixed(1).replace(/\.0$/, '')
  return `${text} ${text === '1' ? 'minute' : 'minutes'}`
}

export function nightStory(o: Observation): string {
  if (o.status === 'rejected') return o.reason ? rejected[o.reason] : 'I threw this night out; the note below says why.'
  const opening = o.status === 'pass' ? 'The planet crossed, and the dip shows clearly enough to pass my checks.' : 'There is a dip, but it is weak enough that I count this night as doubtful.'
  if (!o.ocMin || o.ocMin.err === null) return opening
  const { value, err, clockErr = 0, verified } = o.ocMin
  const side = value < 0 ? 'before' : 'after'
  const size = Math.abs(value) / err
  const reading =
    size <= 1
      ? 'That counts as on time.'
      : size <= 2
        ? 'That is a little off, but no more than chance often gives.'
        : 'That is further off than the error bar explains: something in the night\u2019s data may have pulled it, or the forecast may be out.'
  const forecast = !verified && clockErr > err * 0.7 ? ' Most of that uncertainty is in the forecast itself.' : ''
  return `${opening} Its middle came ${minutes(value)} ${side} the forecast, give or take ${minutes(err)}. ${reading}${forecast}`
}
