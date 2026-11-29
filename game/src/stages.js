// The three stages of the escape: farmyard, barn, kitchen. Each one names its
// palette and how often each danger appears, and the farmer gets faster.
// Every interval is a gap in metres along the run, not seconds.
export const ESCAPE_METERS = 1500;

export const STAGES = [
  {
    name: 'The Farmyard',
    from: 0,
    to: 500,
    skyTop: '#f2a541',
    skyBot: '#fde9c2',
    ground: '#8a5a2b',
    grass: '#7da05a',
    farmerMul: 1.0,
    knifeEvery: [26, 44],
    ovenEvery: [100, 150],
    fenceEvery: [50, 90],
    hayEvery: [70, 120],
    cornEvery: [35, 65],
  },
  {
    name: 'The Barn',
    from: 500,
    to: 1000,
    skyTop: '#b97a3a',
    skyBot: '#e8c491',
    ground: '#6e4520',
    grass: '#6d8a4e',
    farmerMul: 1.07,
    knifeEvery: [20, 34],
    ovenEvery: [80, 120],
    fenceEvery: [40, 70],
    hayEvery: [60, 100],
    cornEvery: [30, 60],
  },
  {
    name: 'The Kitchen',
    from: 1000,
    to: 1500,
    skyTop: '#c96f3f',
    skyBot: '#f4d3a0',
    ground: '#5d3a22',
    grass: '#7a6a55',
    farmerMul: 1.14,
    knifeEvery: [15, 27],
    ovenEvery: [50, 90],
    fenceEvery: [40, 70],
    hayEvery: [60, 110],
    cornEvery: [30, 55],
  },
];

export function stageAt(meters) {
  for (let i = STAGES.length - 1; i >= 0; i--) {
    if (meters >= STAGES[i].from) return { index: i, stage: STAGES[i] };
  }
  return { index: 0, stage: STAGES[0] };
}
