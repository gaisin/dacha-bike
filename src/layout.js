const A = 13.9 * Math.PI / 180, US = [Math.sin(A), Math.cos(A)], UR = [Math.cos(A), -Math.sin(A)];
export const st = (l, s) => [s * US[0] + l * UR[0], s * US[1] + l * UR[1]];
export const toSt = (e, n) => [e * UR[0] + n * UR[1], e * US[0] + n * US[1]];
export const STREET_AZ = 13.9;

export const PANO = {
  entry: { p: [26.5, 108], h: 1.75, tilt: 3.7 },
  cross: { p: [0, 0], h: 1.65, tilt: 1.0 },
};
export const SUN = { az: 279.5, el: 12.5 };

export const ROADS = [
  { id: 'street', name: 'Главная улица', half: 2.75, p: [st(0.4, -110), st(0.4, -60), st(0.35, -20), st(0.7, 0), st(1.0, 20), st(1.0, 60), st(1.0, 88), [24.6, 98], [29.5, 105], [38, 107.6], [52, 104.5], [75, 97], [110, 86]] },
  { id: 'line10w', name: 'Проезд', half: 2.0, twin: 1, p: [st(0, -0.4), st(-8, -1.2), st(-20, -0.5), st(-40, -0.4), st(-85, 0.4)] },
  { id: 'line10e', name: 'Проезд', half: 1.75, twin: 1, p: [st(0, -0.4), st(8, -0.6), st(20, -0.3), st(50, -0.3), st(110, -0.6)] },
  { id: 'line11w', name: 'Проезд', half: 1.9, p: [st(1, 62.5), st(-20, 63), st(-90, 64)] },
  { id: 'line11e', name: 'Проезд', half: 1.9, p: [st(1, 62.5), st(25, 62.5), st(90, 62)] },
  { id: 'line9w', name: 'Проезд', half: 1.8, p: [[-14.8, -62.3], [-24, -62], [-45, -57], [-57, -53.8], [-92, -43.2]] },
  { id: 'line9e', name: 'Проезд', half: 1.8, p: [[-14.8, -62.3], [5.3, -68.4], [30.7, -75.4], [71.3, -86]] },
  { id: 'main', name: 'Дорога к посёлку', half: 3.0, p: [[-148, 158.3], [-120, 146], [-60, 135], [-30, 128.5], [0, 122.2], [30, 118.6], [55, 113.8], [80, 105], [130, 86]] },
];

export const PADS = [
  { c: [23.5, 101.5], r: [6.5, 7.5], az: 20, k: 'road' }, { c: [18.8, 100.2], r: [4.2, 3.2], az: 40, k: 'loose' },
  { c: [29, 113], r: [7, 3.2], az: 95, k: 'loose' }, { c: st(0.6, -0.4), r: [6.2, 5.6], az: 14, k: 'road' }, { c: st(-9.5, -3.6), r: [4, 2.2], az: 104, k: 'loose' }, { c: st(1, 62.5), r: [5.4, 5], az: 14, k: 'road' }, { c: [-14.8, -62.4], r: [5, 5], az: 14, k: 'road' }, { c: [17.5, 105.7], r: [3.6, 8.5], az: 58, k: 'grass' },
];

export const FENCES = [

  { id: 'nw-street', kind: 'sheet', c: '#1f534e', h: 2.15, p: [st(-2.8, 4.7), st(-2.85, 18)], wob: 1 },
  { id: 'nw-street2', kind: 'sheet', c: '#27564f', h: 2.0, p: [st(-2.85, 18), st(-2.95, 40), st(-3.1, 58.3)], wob: 1.3 },
  { id: 'nw-11', kind: 'sheet', c: '#4a5254', h: 1.9, p: [st(-3.1, 58.3), st(-6, 60), st(-26, 60.2)], wob: 1.4 },
  { id: 'nw-10', kind: 'sheet', c: '#204c47', h: 2.2, p: [st(-2.8, 4.7), st(-5.5, 3.1)], wob: 0.8, post0: 1 },
  { id: 'nw-10b', kind: 'sheet', c: '#274b46', h: 2.15, p: [st(-5.5, 3.1), st(-12.8, 2.3)], wob: 2, old: 1 },
  { id: 'nw-10c', kind: 'boards', c: '#6b6459', h: 1.65, p: [st(-12.9, 2.2), st(-24, 2.4)] },
  { id: 'nw-10d', kind: 'sheet', c: '#4b2e24', h: 1.8, p: [st(-24, 2.4), st(-60, 2.8)], wob: 1.5 },

  { id: 'ne-street', kind: 'sheet', c: '#15534f', h: 1.95, p: [st(5.0, 58.3), st(5.2, 34)], fade: 0.55, wob: 1.6 },
  { id: 'ne-street1', kind: 'sheet', c: '#13514d', h: 1.9, p: [st(5.2, 34), st(5.4, 18)], fade: 0.4, wob: 1.6 },
  { id: 'ne-street2', kind: 'sheet', c: '#0f4846', h: 1.95, p: [st(5.4, 18), st(5.5, 7)], wob: 1 },
  { id: 'ne-cut', kind: 'sheet', c: '#10544c', h: 1.95, p: [st(5.5, 7), st(8.6, 3.3)], wob: 1, post0: 1, post1: 1 },
  { id: 'ne-10', kind: 'sheet', c: '#17614f', h: 1.95, p: [st(8.6, 3.3), st(20, 3.3), st(37, 3.3)], fade: 0.2, wob: 1.2 },
  { id: 'ne-10b', kind: 'sheet', c: '#3f6b52', h: 1.8, p: [st(37, 3.3), st(90, 3.1)], wob: 1.4 },

  { id: 'se-10', kind: 'sheet', c: '#174e40', h: 1.95, p: [st(3.6, -4.4), st(14.4, -6.5)], wob: 0.8, rails: 1 },
  { id: 'se-gate', kind: 'gate', c: '#0f48b8', h: 2.0, p: [st(14.4, -6.5), st(17.2, -3.8)] },
  { id: 'se-10b', kind: 'sheet', c: '#2a4a3a', h: 1.8, base: 0.4, baseKind: 'brick', p: [st(17.2, -3.8), st(38, -3.6)], wob: 1.2 },
  { id: 'se-10c', kind: 'sheet', c: '#2f5a48', h: 1.8, p: [st(38, -3.6), st(90, -3.8)], wob: 1.4 },
  { id: 'se-street', kind: 'sheet', c: '#0c5f45', h: 1.8, base: 0.3, p: [st(3.6, -4.4), st(3.65, -44)], wob: 0.7 },
  { id: 'se-street2', kind: 'sheet', c: '#7fae8c', h: 1.7, base: 0.25, p: [st(3.65, -44), st(3.7, -58)], wob: 1 },
  { id: 'se-far', kind: 'sheet', c: '#b2452c', h: 1.8, p: [st(3.7, -68), st(3.6, -110)], wob: 1 },

  { id: 'sw-street', kind: 'sheet', c: '#3d2820', h: 2.45, p: [st(-3.4, -5.7), st(-3.5, -30)], wob: 0.7 },
  { id: 'sw-street2', kind: 'sheet', c: '#4a3a34', h: 2.0, p: [st(-3.5, -30), st(-3.4, -58.5)], wob: 1.2 },
  { id: 'sw-cut', kind: 'sheet', c: '#3d2820', h: 2.5, p: [st(-3.4, -5.7), st(-6.56, -6.42)], wob: 0.6 },
  { id: 'sw-gate', kind: 'gate', c: '#3a241d', h: 2.35, wide: 1, p: [st(-6.6, -6.4), st(-11, -5.45)] },
  { id: 'sw-10', kind: 'sheet', c: '#3e2a22', h: 2.35, p: [st(-11.1, -5.4), st(-18, -4.4), st(-27, -3.4)], wob: 0.8 },
  { id: 'sw-10b', kind: 'sheet', c: '#5a5450', h: 1.8, p: [st(-27, -3.4), st(-75, -3.2)], wob: 1.4 },
  { id: 'sw-far', kind: 'sheet', c: '#9b3b2a', h: 1.8, p: [st(-3.4, -68), st(-3.6, -110)], wob: 1 },

  { id: 'nw2-street', kind: 'sheet', c: '#4b5a5c', h: 1.95, p: [st(-2.7, 67.2), st(-2.6, 78)], wob: 1.4, old: 1 },
  { id: 'nw2-street2', kind: 'sheet', c: '#0f5358', h: 2.0, p: [st(-2.6, 78), st(-2.55, 96.9)], wob: 1 },
  { id: 'nw2-11', kind: 'sheet', c: '#4b5a5c', h: 1.9, p: [st(-2.7, 67.2), st(-6, 65.6), st(-26, 66)], wob: 1.4 },
  { id: 'nw2-front', kind: 'gate', c: '#0f645d', h: 2.05, p: [[20.8, 94.7], [19.6, 95.9]], plain: 1 },
  { id: 'nw2-gate', kind: 'gate', c: '#0e6660', h: 2.05, wide: 1, p: [[19.6, 95.9], [16.7, 97.5]] },
  { id: 'nw2-front2', kind: 'sheet', c: '#0f645d', h: 2.05, p: [[16.7, 97.5], [13.2, 99.3]], wob: 0.6 },
  { id: 'forged', kind: 'forged', c: '#1c376b', h: 1.35, p: [[13.2, 101.2], [16.2, 103.4], [17.4, 108]] },

  { id: 'ne2-front', kind: 'sheet', c: '#155c3a', h: 1.95, p: [[28.3, 94.6], [40, 94.0], [52, 91.6], [70, 87]], wob: 0.9, lift: 0.45 },
  { id: 'ne2-street', kind: 'sheet', c: '#16683f', h: 1.95, p: [[28.3, 94.6], st(4.9, 84)], wob: 1.2, lift: 0.2 },
  { id: 'ne2-street2', kind: 'sheet', c: '#188056', h: 1.9, p: [st(4.9, 84), st(5.0, 67.5)], wob: 2 },
];

export const POLES = [
  { id: 'SE', p: st(3.1, -3.0), h: 8.4, k: 'c', tags: ['street', 'mirror', 'ads'], lean: [0.02, 0.01] },
  { id: 'SW', p: st(-2.6, -4.6), h: 8.6, k: 'c', tags: ['line10', 'meter', 'notice'], strut: [-5.98, -3.5] },
  { id: 'S1', p: [-6.3, -40.5], h: 8.3, k: 'w' }, { id: 'S2', p: [-12.2, -65], h: 8.3, k: 'c' }, { id: 'S3', p: [-11.9, -31], h: 8.6, k: 'c' }, { id: 'S4', p: st(-2.9, -46), h: 8.0, k: 'c' }, { id: 'S5', p: st(-2.9, -78), h: 8.3, k: 'c' }, { id: 'S6', p: st(-2.9, -108), h: 8.3, k: 'c' },
  { id: 'N1', p: [4.7, 30.3], h: 8.4, k: 'c' }, { id: 'N2', p: [10.4, 53.6], h: 8.3, k: 'w' }, { id: 'N3', p: [20.3, 91.9], h: 8.3, k: 'c', tags: ['arrow', 'red', 'notice'] },
  { id: 'NE1', p: [12.7, 34], h: 7.6, k: 'c', lean: [0.03, 0] }, { id: 'NE2', p: [17.2, 50.8], h: 8.2, k: 'w' },
  { id: 'E1', p: st(52.5, -1.8), h: 8.3, k: 'c' }, { id: 'E2', p: st(100, -1.8), h: 8.3, k: 'c' }, { id: 'W1', p: st(-28.5, -2.9), h: 8.3, k: 'c' }, { id: 'W2', p: st(-62, -2.6), h: 8.3, k: 'c' },
  { id: 'Eleft', p: [27.3, 91.6], h: 8.2, k: 'c', lean: [0.035, 0.0], tags: ['adblue', 'adyellow'] },
  { id: 'TP1', p: [22.25, 105.42], h: 8.6, k: 'c' }, { id: 'TP2', p: [23.2, 106.56], h: 8.6, k: 'c' },
  { id: 'M1', p: [38, 101.3], h: 8.4, k: 'c' }, { id: 'M1b', p: [39.3, 101.5], h: 8.0, k: 'c', lean: [-0.06, 0] }, { id: 'M2', p: [64.3, 92.8], h: 8.3, k: 'w' }, { id: 'M3', p: [100, 82], h: 8.3, k: 'w' },
  { id: 'F1', p: [13.5, 127], h: 9.5, k: 'c', strut: [10.6, 128.6] }, { id: 'F2', p: [-60, 150], h: 9.5, k: 'w' },
];

export const WIRES = [
  ['SW', 'N1', 4], ['N1', 'N2', 4], ['N2', 'N3', 4], ['N3', 'TP1', 4], ['SW', 'S3', 4], ['S3', 'S4', 4], ['S4', 'S5', 4], ['S5', 'S6', 4], ['S1', 'S2', 2], ['SE', 'S1', 1],
  ['SW', 'W1', 2], ['W1', 'W2', 2], ['SW', 'SE', 1], ['SE', 'E1', 2], ['E1', 'E2', 2], ['N2', 'NE2', 2], ['NE1', 'NE2', 1], ['TP2', 'M1', 4], ['M1', 'M2', 4], ['M2', 'M3', 4], ['F2', 'F1', 3], ['F1', 'TP1', 3], ['N3', 'Eleft', 1],
];

export const BOLLARDS = [
  { p: [-1.55, 3.2], h: 1.32, w: 0.16 }, { p: [-3.05, 2.95], h: 1.28, w: 0.055, lean: 0.05 }, { p: [-1.15, 5.0], h: 1.2, w: 0.08, lean: -0.03 }, { p: st(4.75, 9.1), h: 1.25, w: 0.12, lean: 0.03 },
];
export const POSTS = [
  { p: [28.8, 97.2], h: 2.25, r: 0.045, c: 'rust' }, { p: [29.1, 95.6], h: 1.5, r: 0.018, c: 'rust' }, { p: [25.9, 89.8], h: 2.9, r: 0.05, c: 'turq', arm: 1 },
  { p: [32.7, 114.6], h: 1.5, r: 0.06, c: 'rust' }, { p: [37.3, 113.6], h: 1.45, r: 0.05, c: 'rust' }, { p: [43.6, 112.4], h: 1.35, r: 0.05, c: 'rust' }, { p: [48.5, 111.5], h: 1.3, r: 0.05, c: 'rust', lean: 0.3 }, { p: [28.4, 115.4], h: 1.1, r: 0.04, c: 'rust' }, { p: [22.2, 116.0], h: 1.35, r: 0.05, c: 'rust' }, { p: [18.4, 116.6], h: 1.35, r: 0.05, c: 'rust' }, { p: [12, 117.8], h: 1.3, r: 0.05, c: 'rust' }, { p: [4, 119.4], h: 1.3, r: 0.05, c: 'rust' },
];

export const HOUSES = [
  { id: 'd1', c: [-5.6, 12.2], w: 7.3, d: 12.5, az: 15, meter: 195, eave: 5.75, ridge: 8.6, wall: 'wood_brown', roof: 'tile', rc: '#4a3a36', over: 0.45, detail: 1, trim: '#26282f', gutter: 1,
    win: [{ f: 'E', u: 5.05, y: 3.75, w: 0.8, h: 1.35, trim: '#27315c' }, { f: 'S', u: 1.15, y: 3.2, w: 1.4, h: 2.0, n: 3, trim: '#e8e8e4' }] },
  { id: 'd2', c: st(-17.3, -17.2), w: 10.4, d: 12.6, az: 13.9, eave: 4.5, ridge: 9.1, wall: 'brick_light', quoin: 'brick_dark', roof: 'tile', rc: '#2b3547', over: 0.55, detail: 1, trim: '#2a3448', gutter: 1, chimney: { u: 1.6, v: -1.5, h: 1.9 }, porch: { u: -0.3, eave: 3.0, ridge: 4.3, w: 4, d: 2.4 },
    win: [{ f: 'N', u: 2.7, y: 4.45, w: 1.05, h: 1.75, trim: '#4a3a34' }, { f: 'N', u: 6.5, y: 4.45, w: 1.05, h: 1.75, trim: '#4a3a34' }, { f: 'E', u: 3, y: 1.2, w: 1.3, h: 1.5, trim: '#4a3a34' }] },
  { id: 'd3', c: [16.9, -15.1], w: 7.0, d: 7.4, az: 103.9, eave: 4.4, ridge: 7.6, wall: 'blue_boards', logs: 1, roof: 'slate', rc: '#a7a5a0', over: 0.5, detail: 1, gable: 'wood_old', trim: '#2c62ae', win: [{ f: 'W', u: 3, y: 2.9, w: 1, h: 1.2, trim: '#e8e8e4' }] },
  { id: 'd4', c: [3.9, 95.4], w: 7.2, d: 11, az: 103.9, eave: 4.35, ridge: 7.7, wall: 'siding', wc: '#c6ab84', roof: 'tile', rc: '#1c7a78', over: 0.4, detail: 1, trim: '#e6d3b4', win: [{ f: 'E', u: 2.8, y: 3.95, w: 1.2, h: 1.6, trim: '#eef0ee' }, { f: 'E', u: 4.3, y: 1.3, w: 1.0, h: 1.35, trim: '#eef0ee' }, { f: 'N', u: 3, y: 1.4, w: 1.2, h: 1.3, trim: '#eef0ee' }] },
  { id: 'd5', c: [13.2, 87.6], w: 4.2, d: 7.5, az: 103.9, eave: 2.7, ridge: 3.3, wall: 'siding', wc: '#c9ab85', roof: 'flat', rc: '#d8d8d2', over: 0.35, shed: 1, trim: '#e8e8e4', win: [] },
  { id: 'd6', c: [6.0, 76.6], w: 8.4, d: 9.6, az: 13.9, eave: 3.2, ridge: 6.6, wall: 'wood_brown', roof: 'tile', rc: '#5a4a4c', over: 0.4, trim: '#5a4638', win: [{ f: 'N', u: 3.4, y: 1.4, w: 1, h: 1.2, trim: '#e8e8e4' }] },
  { id: 'd7', c: [57.5, 83.5], w: 9.5, d: 11, az: 13.9, eave: 6.2, ridge: 9.4, wall: 'plaster', wc: '#c9b59a', roof: 'hip', rc: '#4d3230', over: 0.6, detail: 1, trim: '#5a3a34', win: [{ f: 'N', u: 3, y: 4.0, w: 1.1, h: 1.4, trim: '#6a4a40' }, { f: 'N', u: 6.8, y: 4.0, w: 1.1, h: 1.4, trim: '#6a4a40' }, { f: 'W', u: 3, y: 4.0, w: 1.1, h: 1.4, trim: '#6a4a40' }] },
  { id: 'd8', c: [48.5, 87.0], w: 5, d: 6, az: 13.9, eave: 2.6, ridge: 5.3, wall: 'wood_brown', roof: 'tile', rc: '#6b4034', over: 0.4, trim: '#2f7a40', win: [{ f: 'N', u: 2, y: 2.6, w: 0.9, h: 0.9, trim: '#e8e8e4' }] },
  { id: 'shedG', c: [38.8, 84.0], w: 5, d: 7.5, az: 103.9, eave: 2.4, ridge: 4.5, wall: 'plaster', wc: '#d9d6cc', roof: 'tile', rc: '#17603f', over: 0.3, trim: '#dddddd', win: [] },
  { id: 'd9', c: [36.5, 72.8], w: 8, d: 10.5, az: 103.9, eave: 3.3, ridge: 6.4, wall: 'plaster', wc: '#b9ab98', roof: 'tile', rc: '#5a3b3c', over: 0.5, trim: '#cfcac0', win: [{ f: 'W', u: 3, y: 1.4, w: 1.1, h: 1.3, trim: '#e8e8e4' }] },
  { id: 'd10', c: [25.2, 52.4], w: 8, d: 9.6, az: 103.9, eave: 3.2, ridge: 6.3, wall: 'siding', wc: '#cdbf9c', roof: 'tile', rc: '#14708a', over: 0.4, trim: '#e8e8e4', win: [{ f: 'W', u: 3.3, y: 1.4, w: 1.1, h: 1.3, trim: '#e8e8e4' }] },
  { id: 'd11', c: [24.7, 18.8], w: 4.6, d: 9, az: 14, eave: 2.6, ridge: 4.6, wall: 'wood_old', wc: '#a58f70', roof: 'slate', rc: '#b9b8b2', over: 0.4, trim: '#8a7a60', win: [] },
  { id: 'd12', c: [40.0, -1.0], w: 9, d: 10, az: 13.9, eave: 3.6, ridge: 7.9, wall: 'plaster', wc: '#c2bcb0', roof: 'tile', rc: '#74403d', over: 0.5, trim: '#e8e8e4', win: [{ f: 'W', u: 4, y: 1.6, w: 1.2, h: 1.3, trim: '#e8e8e4' }] },
  { id: 'shed10', c: [20.5, 0.6], w: 3, d: 9, az: 103.9, eave: 2.3, ridge: 2.6, wall: 'green_sheet', roof: 'flat', rc: '#6a5a50', over: 0.3, shed: 1, win: [] },
  { id: 'd13', c: [47.5, -21.0], w: 8, d: 10, az: 13.9, eave: 3.2, ridge: 7.6, wall: 'plaster', wc: '#c9c4b9', roof: 'tile', rc: '#0f6a5c', over: 0.5, trim: '#e8e8e4', win: [{ f: 'W', u: 3.4, y: 1.4, w: 1.1, h: 1.3, trim: '#e8e8e4' }] },
  { id: 'd14', c: [75, -35], w: 9, d: 9, az: 13.9, eave: 3.4, ridge: 7.4, wall: 'plaster', wc: '#e0a878', roof: 'tile', rc: '#1f9a9a', over: 0.5, trim: '#e8e8e4', win: [{ f: 'W', u: 4, y: 1.5, w: 1.2, h: 1.4, trim: '#e8e8e4' }] },
  { id: 'd15', c: [-36, -6.0], w: 8.2, d: 11, az: 13.9, eave: 3.0, ridge: 7.2, wall: 'siding', wc: '#cfcdc6', roof: 'mansard', rc: '#8d9296', over: 0.35, trim: '#e8e8e4', win: [{ f: 'N', u: 3.3, y: 4.1, w: 0.8, h: 1.0, trim: '#e8e8e4' }, { f: 'N', u: 4.6, y: 4.1, w: 0.8, h: 1.0, trim: '#e8e8e4' }] },
  { id: 'd16', c: [-45, 20.5], w: 9, d: 11, az: 13.9, eave: 3.8, ridge: 6.4, wall: 'wood_brown', roof: 'tile', rc: '#6e3a34', over: 0.5, trim: '#6a4a3a', win: [{ f: 'S', u: 4, y: 1.5, w: 1.2, h: 1.3, trim: '#e8e8e4' }] },
  { id: 'd17', c: [-63, 26], w: 9, d: 10, az: 13.9, eave: 3.6, ridge: 6.8, wall: 'wood_brown', roof: 'tile', rc: '#7a2f2c', over: 0.5, trim: '#6a4a3a', win: [] },
  { id: 'd18', c: [-55, -3], w: 9, d: 9, az: 103.9, eave: 3.0, ridge: 6.2, wall: 'plaster', wc: '#cfc8ba', roof: 'tile', rc: '#1f6a3a', over: 0.4, trim: '#e8e8e4', win: [] },
  { id: 'd19', c: [-18, 60], w: 9, d: 11, az: 103.9, eave: 3.4, ridge: 7.2, wall: 'plaster', wc: '#cbbfae', roof: 'tile', rc: '#2f7fa8', over: 0.5, trim: '#e8e8e4', win: [] },
  { id: 'd20', c: [-16.5, 80], w: 8.6, d: 10, az: 13.9, eave: 3.2, ridge: 7.0, wall: 'siding', wc: '#c8b290', roof: 'tile', rc: '#2a8aa0', over: 0.5, trim: '#e8e8e4', win: [] },
  { id: 'd21', c: [-19.5, 32], w: 5, d: 6, az: 103.9, eave: 2.4, ridge: 4.6, wall: 'wood_old', roof: 'tile', rc: '#1c8a72', over: 0.3, trim: '#8a7a60', win: [] },
  { id: 'd22', c: [-23.6, -52.5], w: 9, d: 11.2, az: 13.9, eave: 3.4, ridge: 8.0, wall: 'wood_brown', roof: 'tile', rc: '#7a2530', over: 0.5, trim: '#5a4638', win: [{ f: 'N', u: 4, y: 3.9, w: 1.1, h: 1.3, trim: '#e8e8e4' }] },
  { id: 'd23', c: [-41, -49], w: 8, d: 10, az: 13.9, eave: 3.2, ridge: 7.2, wall: 'wood_old', roof: 'slate', rc: '#6f7072', over: 0.5, trim: '#8a8a80', win: [{ f: 'N', u: 3.5, y: 3.6, w: 1.1, h: 1.3, trim: '#e8e8e4' }] },
  { id: 'd24', c: [-11.6, -17.5], w: 5.5, d: 6, az: 13.9, eave: 2.5, ridge: 3.6, wall: 'brick_light', roof: 'tile', rc: '#2b3547', over: 0.4, trim: '#2a3448', win: [] },
  { id: 'd25', c: [6.0, -56], w: 7.5, d: 14, az: 13.9, eave: 3.0, ridge: 6.2, wall: 'plaster', wc: '#c9c2b4', roof: 'tile', rc: '#a02c38', over: 0.4, trim: '#e8e8e4', win: [] },
  { id: 'd26', c: [5.4, -28.5], w: 3.4, d: 8, az: 103.9, eave: 2.4, ridge: 2.9, wall: 'plaster', wc: '#d9d6cc', roof: 'flat', rc: '#c9c7c0', over: 0.3, shed: 1, win: [] },
  { id: 'd27', c: [-30, -78], w: 9, d: 11, az: 13.9, eave: 3.2, ridge: 7.4, wall: 'plaster', wc: '#cfc8ba', roof: 'tile', rc: '#5a5d66', over: 0.5, trim: '#e8e8e4', win: [] },
];

export const TREES = [
  { k: 'spruce', p: [6.3, -9.2], h: 9.6, r: 3.0, dry: 1 }, { k: 'spruce', p: [9.6, -11.2], h: 8.0, r: 2.5 }, { k: 'apple', p: [9.0, -9.0], h: 4.8, r: 2.4 },
  { k: 'cherry', p: [5.4, -15.2], h: 7.6, r: 2.9 }, { k: 'cherry', p: [2.6, -18.2], h: 7.8, r: 2.9 }, { k: 'apple', p: [1.2, -23], h: 6.6, r: 2.8 }, { k: 'apple', p: [-0.6, -30], h: 5.0, r: 2.4 }, { k: 'apple', p: [-2.8, -39], h: 4.6, r: 2.4 }, { k: 'cherry', p: [-4, -47], h: 5, r: 2.4 },
  { k: 'maple', p: [16.2, 17.2], h: 8.6, r: 2.5 }, { k: 'maple', p: [19.5, 13.4], h: 6.6, r: 2.2 }, { k: 'apple', p: [13.6, 21.5], h: 4.8, r: 2.6 }, { k: 'apple', p: [15.0, 26], h: 5.2, r: 2.8 }, { k: 'cherry', p: [16.6, 31], h: 6.0, r: 2.8 }, { k: 'apple', p: [18.2, 36.6], h: 5.6, r: 2.8 }, { k: 'maple', p: [19.8, 41.5], h: 6.4, r: 2.8 }, { k: 'apple', p: [21, 46], h: 5.4, r: 2.6 }, { k: 'apple', p: [22, 24], h: 5.2, r: 2.6 }, { k: 'cherry', p: [26, 29], h: 6, r: 2.8 }, { k: 'apple', p: [30, 14], h: 5, r: 2.4 }, { k: 'apple', p: [26, 7.5], h: 4.6, r: 2.2 }, { k: 'apple', p: [32, 7], h: 4.8, r: 2.2 },
  { k: 'cherry', p: [0.0, 25.6], h: 5.4, r: 2.4 }, { k: 'maple', p: [1.4, 33], h: 7.8, r: 2.8 }, { k: 'apple', p: [3.4, 40], h: 5.4, r: 2.6 }, { k: 'apple', p: [5.8, 47], h: 5.4, r: 2.6 }, { k: 'cherry', p: [-6, 30], h: 5.8, r: 2.6 }, { k: 'apple', p: [-9, 42], h: 5.2, r: 2.6 }, { k: 'apple', p: [-12, 24], h: 5, r: 2.4 },
  { k: 'cherry', p: st(6.9, 90.5), h: 7.0, r: 3.4 }, { k: 'maple', p: st(7.0, 85.0), h: 7.8, r: 3.3 }, { k: 'cherry', p: st(6.3, 80), h: 6.8, r: 3.2 }, { k: 'apple', p: st(6.4, 74.5), h: 6.0, r: 2.8 }, { k: 'apple', p: st(6.6, 69.5), h: 5.4, r: 2.4 }, { k: 'cherry', p: [35, 90.5], h: 5.0, r: 2.2 }, { k: 'maple', p: [46, 80], h: 5.6, r: 2.4 }, { k: 'apple', p: [40, 78], h: 5.2, r: 2.4 }, { k: 'cherry', p: [68, 84], h: 6.4, r: 2.8 }, { k: 'maple', p: [73, 86], h: 6.8, r: 2.8 },
  { k: 'apple', p: st(-4.6, 74), h: 4.4, r: 2.2 }, { k: 'cherry', p: st(-4.4, 70), h: 4.4, r: 2.0 }, { k: 'apple', p: [8.6, 103.4], h: 4.4, r: 2.4 }, { k: 'cherry', p: [3, 104], h: 4.2, r: 2.2 }, { k: 'spruce', p: [-9, 90], h: 6.4, r: 2.0 },
  { k: 'cherry', p: st(-27, -7), h: 5.6, r: 2.4 }, { k: 'maple', p: st(-35, -7.6), h: 6.4, r: 2.6 }, { k: 'apple', p: [-30.5, 13], h: 5, r: 2.4 }, { k: 'cherry', p: st(-50, -6.6), h: 5.6, r: 2.6 }, { k: 'maple', p: st(-68, -7), h: 7, r: 3 }, { k: 'apple', p: [-46, -14], h: 5, r: 2.4 }, { k: 'cherry', p: [-27.5, -14], h: 5.2, r: 2.2 }, { k: 'maple', p: [-74, 7], h: 7.5, r: 3 },
  { k: 'apple', p: st(27, -7.5), h: 4.6, r: 2.0 }, { k: 'apple', p: st(35, -7.5), h: 4.2, r: 2.0 }, { k: 'maple', p: [56, -8.5], h: 5.6, r: 2.0 }, { k: 'apple', p: [27, 1.5], h: 4.4, r: 2.0 }, { k: 'cherry', p: [28, -24], h: 5.4, r: 2.6 }, { k: 'apple', p: [22, -30], h: 5, r: 2.4 }, { k: 'maple', p: [10, -36], h: 6, r: 2.6 }, { k: 'maple', p: [66, -8], h: 6, r: 2.4 }, { k: 'cherry', p: [84, -14], h: 5.6, r: 2.4 },
  { k: 'cherry', p: [-15, -38], h: 5, r: 2.4 }, { k: 'maple', p: [-20, -70], h: 7, r: 3 }, { k: 'apple', p: [-9, -72], h: 6, r: 2.8 }, { k: 'cherry', p: [-32, -34], h: 5.4, r: 2.6 }, { k: 'maple', p: [-14, -92], h: 7, r: 3 }, { k: 'maple', p: [-30, -98], h: 7.5, r: 3 },
];

const PA = 14.5 * Math.PI / 180;
export const PLOT = { c: [-178.1, -173], az: 14.5, u: [-13.2, 6.5], v: [-17.2, 12.5] };
export const pl = (u, v) => [PLOT.c[0] + u * Math.cos(PA) + v * Math.sin(PA), PLOT.c[1] - u * Math.sin(PA) + v * Math.cos(PA)];
export const toPl = (e, n) => { const x = e - PLOT.c[0], y = n - PLOT.c[1]; return [x * Math.cos(PA) - y * Math.sin(PA), x * Math.sin(PA) + y * Math.cos(PA)]; };
export const inPlot = (e, n, pad = 0) => { const [u, v] = toPl(e, n); return u > PLOT.u[0] - pad && u < PLOT.u[1] + pad && v > PLOT.v[0] - pad && v < PLOT.v[1] + pad; };

ROADS.push(
  { id: 'street2', name: 'Главная улица', half: 2.4, z: 1, p: [st(0.4, -110), st(0.3, -130.5), st(0.2, -160), st(0, -194.8), st(0.2, -240)] },
  { id: 'line8w', name: 'Проезд', half: 1.9, z: 1, p: [st(0, -130.5), st(-30, -131), st(-90, -130.4)] },
  { id: 'line8e', name: 'Проезд', half: 1.9, z: 1, p: [st(0, -130.5), st(50, -131.2)] },
  { id: 'line7w', name: 'Проезд', half: 2.0, z: 1, p: [st(0, -194.8), st(-32, -195.7), st(-62, -195.2), st(-86, -192.4), st(-102, -192.1), st(-117, -192.4), st(-132, -193.7), st(-148, -193.8), st(-185, -193.2)] },
  { id: 'line7e', name: 'Проезд', half: 1.9, z: 1, p: [st(0, -194.8), st(50, -195.2)] },
);
PADS.push(
  { c: st(0, -130.5), r: [5, 5], az: 14, k: 'road' }, { c: st(0, -195), r: [5.6, 5.4], az: 14, k: 'road' },

  { c: pl(-3.3, 14.6), r: [2.6, 3], az: PLOT.az, k: 'road', box: 1 }, { c: pl(-0.3, 9.1), r: [5.4, 3.3], az: PLOT.az, k: 'road', box: 1 }, { c: pl(-4.35, -3.2), r: [0.62, 9], az: PLOT.az, k: 'road', box: 1 }, { c: pl(-4.6, -11.2), r: [2.1, 1], az: PLOT.az, k: 'road', box: 1 },
);
FENCES.push(

  { id: 'z-w9', kind: 'sheet', c: '#5d4a3c', h: 1.8, p: [st(-3.6, -110), st(-3.6, -126.2), st(-6.5, -127.3), st(-75, -127.4)], wob: 1.3 },
  { id: 'z-e9', kind: 'sheet', c: '#2f5f4a', h: 1.85, p: [st(3.6, -110), st(3.7, -126.4), st(6.5, -127.8), st(48, -128.3)], wob: 1.2 },
  { id: 'z-w8', kind: 'sheet', c: '#1f6a6c', h: 1.95, p: [st(-75, -133.4), st(-6.5, -133.9), st(-3.7, -135), st(-3.7, -152)], wob: 1 },
  { id: 'z-w8b', kind: 'boards', c: '#7a7060', h: 1.6, p: [st(-3.7, -152), st(-3.8, -170)] },
  { id: 'z-w8c', kind: 'sheet', c: '#7b3b2c', h: 1.9, p: [st(-3.8, -170), st(-3.8, -189), st(-6.6, -191.4), st(-20, -192)], wob: 1.2 },
  { id: 'z-e8', kind: 'sheet', c: '#8a9094', h: 1.8, p: [st(48, -134.4), st(6.6, -134), st(3.7, -135.2), st(3.7, -160)], wob: 1.5 },
  { id: 'z-e8b', kind: 'sheet', c: '#22364f', h: 2.0, base: 0.25, p: [st(3.7, -160), st(3.8, -189.4), st(6.5, -191.5), st(48, -192)], wob: 0.8 },
  { id: 'z-w7', kind: 'sheet', c: '#4a2c25', h: 2.05, p: [st(-3.8, -240), st(-3.8, -200.8), st(-6.4, -199.2), st(-23, -199.5)], wob: 0.8 },
  { id: 'z-e7', kind: 'sheet', c: '#2b5b46', h: 1.8, p: [st(3.8, -240), st(3.8, -200.4), st(6.4, -198.8), st(48, -198.8)], wob: 1.2 },

  { id: 'z-s1g', kind: 'gate', c: '#4a2c25', h: 2.05, wide: 1, p: [st(-23, -199.5), st(-27.5, -199.5)] },
  { id: 'z-s1', kind: 'sheet', c: '#4a2c25', h: 2.05, p: [st(-27.5, -199.5), st(-46, -199.5)], wob: 0.7 },
  { id: 'z-s2', kind: 'sheet', c: '#8d9496', h: 1.8, p: [st(-46, -199.5), st(-62, -199.1), st(-76, -197.1)], wob: 1.6, old: 1 },
  { id: 'z-s3', kind: 'sheet', c: '#8a3a28', h: 1.85, p: [st(-76, -197.1), st(-85, -196.4)], wob: 1 },
  { id: 'z-s4', kind: 'sheet', c: '#5f7386', h: 1.95, base: 0.3, p: [st(-85, -196.4), st(-103, -196.4)], wob: 0.6 },
  { id: 'z-s5', kind: 'sheet', c: '#4d5a5c', h: 1.8, p: [st(-103, -196.4), st(-112.5, -196.7)], wob: 1.2 },
  { id: 'z-s5g', kind: 'gate', c: '#37454f', h: 1.95, wide: 1, p: [st(-112.5, -196.7), st(-117, -196.9)] },
  { id: 'z-s6', kind: 'sheet', c: '#4f6b5a', h: 1.8, p: [st(-117, -196.9), pl(6.5, 12.5)], wob: 1.1 },

  { id: 'z-homefront', kind: 'sheet', c: '#12694a', cin: '#a3b8c4', cp: '#1f4630', front: -1, h: 1.85, p: [pl(6.5, 12.5), pl(-1.0, 12.5)], wob: 0.35 },
  { id: 'z-s8', kind: 'sheet', c: '#6a4434', h: 1.85, p: [pl(-11.6, 12.4), pl(-23, 12.6), st(-185, -197.4)], wob: 1 },

  { id: 'z-n1', kind: 'sheet', c: '#35735c', h: 1.85, p: [st(-20, -192), st(-34, -192)], wob: 1.2 },
  { id: 'z-n2', kind: 'boards', c: '#6e685c', h: 1.55, p: [st(-34, -192), st(-60, -191.4), st(-76, -189)] },
  { id: 'z-n3', kind: 'sheet', c: '#3c6b4b', h: 1.75, p: [st(-76, -189), st(-90, -188), st(-108, -187.8)], wob: 1.8, old: 1 },
  { id: 'z-n4', kind: 'sheet', c: '#6d4a35', h: 1.9, p: [st(-108, -187.8), st(-121, -188.1)], wob: 0.8 },
  { id: 'z-n5', kind: 'boards', c: '#857c6a', h: 1.3, p: [st(-121, -188.1), st(-140, -189.1)] },
  { id: 'z-n6', kind: 'sheet', c: '#466a58', h: 1.75, p: [st(-140, -189.1), st(-185, -189)], wob: 1.3 },

  { id: 'y-east', kind: 'sheet', c: '#1d8f55', h: 1.55, p: [pl(6.5, 12.5), pl(6.5, -17.2)], wob: 0.6, inner: 1 },
  { id: 'y-south', kind: 'sheet', c: '#9ea4a8', h: 1.8, p: [pl(6.5, -17.2), pl(-13.2, -17.2)], wob: 1.2, inner: 1 },
  { id: 'y-west', kind: 'mesh', c: '#4a2f24', h: 1.45, p: [pl(-11.7, 5.6), pl(-13.2, 5.4), pl(-13.2, -17.2)], inner: 1 },
);
for (const f of FENCES) if (/^[zy]-/.test(f.id)) f.z = 1;
{
  const P = [['S7', st(-2.9, -139)], ['S8', st(-2.9, -167)], ['S9', st(-3.0, -190.3)], ['L1', st(-31, -191.3)], ['L2', st(-61, -190.7)], ['L3', st(-91, -187.4)], ['L4', st(-120, -187.6)], ['L5', st(-151, -188.6)], ['L6', st(-181, -188.6)]];
  P.forEach(([id, p], i) => POLES.push({ id, p, h: 8.2 + (i * 0.37 % 1) * 0.3, k: i % 4 === 2 ? 'w' : 'c', z: 1 })); const ids = ['S6', ...P.map(p => p[0])]; for (let i = 0; i + 1 < ids.length; i++) WIRES.push([ids[i], ids[i + 1], 4]);
}
const w = (f, u, y, w, h, trim = '#e8e8e4') => ({ f, u, y, w, h, trim }), Z = (id, c, w_, d, az, eave, ridge, wall, wc, roof, rc, win = [], more = {}) => HOUSES.push({ id, c, w: w_, d, az, eave, ridge, wall, wc, roof, rc, over: 0.45, trim: '#d9d6cc', win, z: 1, ...more });
Z('z1', st(-14.8, -141.5), 10, 12, 13.9, 3.2, 7.6, 'siding', '#cfc6b0', 'tile', '#1d6a78', [w('E', 4, 1.5, 1.2, 1.4), w('N', 5, 4.2, 1.1, 1.3)]);
Z('z2', st(15.9, -140), 7.5, 9, 103.9, 3, 5.9, 'plaster', '#c9c4b9', 'tile', '#97a6b8', [w('W', 3.6, 1.4, 1.1, 1.3)]);
Z('z3', st(15.2, -171.5), 12, 12, 13.9, 5.5, 8.8, 'plaster', '#d6ccb8', 'hip', '#30384f', [w('W', 3, 1.5, 1.2, 1.5), w('W', 8, 4.0, 1.1, 1.3), w('W', 3, 4.0, 1.1, 1.3)]);
Z('z4', st(9.4, -183.5), 7, 8, 13.9, 2.9, 5.6, 'brick_light', undefined, 'tile', '#566a79', [w('W', 4, 1.4, 1.1, 1.3)]);
Z('z5', st(35, -183), 7, 10, 13.9, 3, 6.4, 'plaster', '#c8bda6', 'tile', '#2c3850');
Z('z6', st(30.5, -121.5), 8, 8, 103.9, 3, 6.4, 'plaster', '#d2c7b0', 'tile', '#a83238', [w('S', 4, 1.4, 1.1, 1.3)]);
Z('z7', st(15.6, -76.5), 10, 11, 13.9, 3.4, 7.8, 'plaster', '#cfc6b4', 'tile', '#ad3a3a', [w('W', 5, 1.5, 1.2, 1.4)]);
Z('z8', st(7.2, -85), 5, 8, 13.9, 2.5, 4.4, 'siding', '#c9b290', 'tile', '#a34442');
Z('z9', st(-56.9, -146), 8, 14, 13.9, 3.2, 7, 'plaster', '#cbbfa8', 'tile', '#a4373b', [w('N', 4, 4, 1.1, 1.2)]);
Z('z10', st(-39.6, -143), 7, 12, 13.9, 3, 6.6, 'wood_brown', undefined, 'tile', '#4d3634', [w('N', 3.5, 3.8, 1, 1.2)]);
Z('z11', st(-31, -120.6), 8, 9, 13.9, 2.9, 6, 'wood_old', undefined, 'tile', '#a55e2a', [w('S', 4, 1.4, 1.1, 1.3)]);
Z('z12', st(-56.3, -121.5), 8, 9, 13.9, 3, 5.8, 'plaster', '#c9c4b9', 'slate', '#8c979e');
Z('z13', st(-75, -121), 9, 13, 103.9, 3, 6.8, 'plaster', '#bfae94', 'tile', '#4c3330');
Z('z14', st(-18.6, -207.6), 11, 12, 13.9, 4.8, 8.2, 'brick_light', undefined, 'hip', '#432f2c', [w('N', 3, 1.5, 1.2, 1.5, '#5a3a30'), w('N', 8, 1.5, 1.2, 1.5, '#5a3a30'), w('E', 4, 1.5, 1.2, 1.5, '#5a3a30')]);
Z('z15', st(-37, -208.4), 14, 13, 13.9, 5.6, 9, 'plaster', '#cdb898', 'hip', '#432f2c', [w('N', 3, 1.6, 1.2, 1.5, '#5a3a30'), w('N', 7, 4.0, 1.2, 1.4, '#5a3a30'), w('N', 11, 1.6, 1.2, 1.5, '#5a3a30')]);
Z('z16', st(-55.4, -216.5), 10, 10, 13.9, 3.2, 7.2, 'wood_old', undefined, 'tile', '#7f8a94');
Z('z17', st(-60, -204.2), 4.6, 6, 13.9, 2.4, 3.2, 'siding', '#cfcdc6', 'flat', '#c3c7c8', [], { shed: 1 });
Z('z18', st(-79.6, -203), 5.6, 9, 13.9, 2.8, 5.6, 'wood_brown', undefined, 'tile', '#a4462c', [w('N', 2.8, 1.3, 1.1, 1.2)]);
Z('z19', st(-93.6, -203.4), 10, 10, 13.9, 5.6, 8.4, 'plaster', '#e2dfd6', 'hip', '#7f8d9c', [w('N', 3, 1.5, 1.3, 1.5), w('N', 7, 1.5, 1.3, 1.5), w('N', 3, 4.1, 1.2, 1.4), w('N', 7, 4.1, 1.2, 1.4), w('W', 5, 4.1, 1.2, 1.4)]);
Z('z20', st(-107, -201.4), 6, 7, 13.9, 2.6, 3.4, 'siding', '#d8d4c8', 'flat', '#d6d7d3', [], { shed: 1 });
Z('z21', st(-109.6, -214), 8.5, 14.5, 14.5, 3.1, 7.3, 'wood_old', undefined, 'tile', '#574d51', [w('N', 4.2, 4, 1, 1.2), w('W', 5, 1.4, 1.1, 1.3)], { detail: 1 });
Z('339', pl(-21, 5.4), 7.2, 8.8, 14.5, 3.3, 7.2, 'timber', '#c07a30', 'tile', '#4b3031', [w('S', 4, 4.0, 1, 1.25, '#efeee8'), w('S', 5.6, 1.4, 1.1, 1.4, '#efeee8'), w('E', 3, 1.4, 1.1, 1.3, '#efeee8'), w('E', 6.6, 1.4, 1.1, 1.3, '#efeee8')], { detail: 1, trim: '#7a4a22' });
Z('z23', st(-115.4, -178.6), 9, 13, 13.9, 3.4, 7.4, 'plaster', '#b9a288', 'tile', '#46303a', [w('S', 3, 1.5, 1.2, 1.4), w('S', 6, 1.5, 1.2, 1.4), w('S', 4.5, 4.4, 1.1, 1.2)]);
Z('z24', st(-38.4, -185.6), 8, 8, 13.9, 3, 6, 'siding', '#d2c39c', 'hip', '#1a7d68', [w('S', 4, 1.4, 1.2, 1.3)]);
Z('z25', st(-54.5, -183), 9, 8, 13.9, 3, 5.8, 'wood_old', undefined, 'slate', '#7d8488', [w('S', 4, 1.4, 1.1, 1.2)]);
Z('z26', st(-32.7, -167), 8, 8, 103.9, 3, 6.2, 'siding', '#c7bfa8', 'tile', '#1c7c77');
Z('z27', [-160, -119], 10, 15, 13.9, 3.4, 7.6, 'plaster', '#bba98e', 'tile', '#5b4a40'); Z('z28', [-178, -131], 8, 10, 13.9, 3, 6.8, 'plaster', '#c9bda6', 'tile', '#5a3b3a');
Z('z29', [-207, -137], 8, 10, 13.9, 3, 6.8, 'wood_brown', undefined, 'tile', '#4a3131'); Z('z30', [-190, -209.5], 12, 12, 13.9, 4.6, 8.8, 'blue_boards', '#2b8f86', 'tile', '#3c8f8c', [w('N', 6, 5.4, 1, 1.2)]);
Z('z31', [-210, -178], 8, 9, 13.9, 3.2, 6.6, 'plaster', '#cbbfa8', 'tile', '#b5313a'); Z('z33', pl(-7.8, -21.8), 5, 5, 14.5, 2.4, 3.6, 'wood_old', undefined, 'tile', '#b9bfc2'); Z('z34', pl(3.0, -21.4), 6, 6, 14.5, 2.6, 4.2, 'wood_old', undefined, 'tile', '#9fb0b6');
Z('z35', [-206, -207], 6, 10, 13.9, 3, 6.4, 'plaster', '#cbbfa8', 'tile', '#a4303a', [w('N', 3, 4, 1, 1.1)]);

const BR = '#35231d';
HOUSES.push(
  { id: 'home', c: pl(0, 0.75), w: 6.9, d: 7.6, az: 14.5, base: 0.7, eave: 4.9, ridge: 7.8, wall: 'timber', wallW: 'timberW', wc: '#a2622b', roof: 'tile', rc: '#33262a', over: 0.7, detail: 1, trim: BR, roofless: 1, z: 1,
    win: [w('N', 1.6, 1.65, 1.3, 1.5, BR), w('W', 1.2, 1.65, 0.75, 1.45, BR), w('W', 2.72, 2.15, 0.42, 0.72, BR), w('W', 5.3, 1.65, 1.2, 1.5, BR), w('S', 1.75, 0.75, 0.95, 2.1, BR), w('S', 4.4, 1.65, 1.2, 1.5, BR), w('E', 1.8, 1.65, 1.2, 1.5, BR), w('E', 5.6, 1.65, 1.2, 1.5, BR)] },
  { id: 'homeg', c: pl(-8.7, 9.2), w: 5.8, d: 6.6, az: 14.5, eave: 2.5, ridge: 3.2, wall: 'siding', wc: '#d9c69c', roof: 'flat', rc: '#c9ccc9', shed: 1, over: 0.32, detail: 1, trim: BR, z: 1, win: [w('S', 1.7, 1.45, 1.0, 0.5, BR), w('S', 3.95, 1.45, 1.0, 0.5, BR)] },
  { id: 'homew', c: pl(-9.6, -15.4), w: 1.3, d: 1.35, az: 104.5, eave: 1.95, ridge: 2.95, wall: 'siding', wc: '#d9c69c', roof: 'tile', rc: '#2f2325', over: 0.16, detail: 1, trim: BR, z: 1, win: [] },
  { id: 'homeb', c: pl(-3.8, -14.6), w: 4.2, d: 6, az: 104.5, eave: 2.4, ridge: 4.5, over: 0.35, roof: 'tile', skip: 1, z: 1, win: [] },
  { id: 'homet', c: pl(0.53, -4.45), w: 5.84, d: 2.8, az: 14.5, eave: 2.9, ridge: 3.9, over: 0.35, roof: 'tile', skip: 1, z: 1, win: [] },
);

export const WALLS = [[pl(1.4, 4.6), pl(1.4, 5.85), pl(-3.3, 5.85), pl(-3.3, 4.6)], [pl(-2.4, -4.6), pl(-3.45, -4.6), pl(-3.45, -3.05)], [pl(-5.8, 5.9), pl(-5.3, 5.2), pl(-5.3, -9.9), pl(-7.0, -10), pl(-7.0, -12.6)]];
export const BLOCKS = [[...pl(-5.3, 7.0), 0.4], [...pl(6.0, 4.2), 0.5], [...pl(6.0, 2.2), 0.5], [...pl(6.0, 0.4), 0.5]];

export const LIMITS = [[-70, 85, -66, 122], [-48, 16, -146, -60], [-216, 2, -212, -140]];

export const DECKS = [[0.15, 5.1, 6.3, 11.2, 0.07], [-5.7, 0.12, 5.9, 12.6, 0.035], [-5.06, -3.62, -12.3, 5.9, 0.055], [-5.0, -2.2, -12.4, -10.2, 0.05]];
export const deck = (e, n) => { if (!inPlot(e, n, 0.5)) return 0; const [u, v] = toPl(e, n); let h = 0; for (const d of DECKS) if (u > d[0] && u < d[1] && v > d[2] && v < d[3]) h = Math.max(h, d[4]); return h; };
TREES.push(
  { k: 'thuja', p: pl(-12.2, 2.2), h: 4.6, r: 0.95, z: 1 }, { k: 'cherry', p: pl(-9.4, 4.7), h: 5.6, r: 1.9, z: 1 }, { k: 'apple', p: pl(-11.7, -0.7), h: 4.3, r: 1.8, z: 1 }, { k: 'apple', p: pl(-11.2, -4.4), h: 4.4, r: 1.9, z: 1 }, { k: 'maple', p: pl(-7.4, -14.6), h: 5.4, r: 1.7, z: 1 }, { k: 'apple', p: pl(-12.4, -12.6), h: 3.8, r: 1.6, z: 1 },
  { k: 'maple', p: pl(-14.6, 5.0), h: 5.2, r: 1.9, z: 1 }, { k: 'apple', p: pl(8.6, 3.4), h: 3.4, r: 1.7, z: 1 }, { k: 'cherry', p: pl(8.9, -0.6), h: 3.8, r: 1.8, z: 1 }, { k: 'apple', p: pl(9, -5.5), h: 4, r: 1.9, z: 1 }, { k: 'apple', p: pl(4.6, -13.4), h: 4.2, r: 1.9, z: 1 }, { k: 'spruce', p: pl(-19, -9), h: 5.5, r: 1.6, z: 1 },
);

import { SNT } from './snt_data.js';
const fixed = new Map(SNT.FIX.filter(f => /^z/.test(f.id)).map(f => [f.id, f])); for (const h of HOUSES) { const f = fixed.get(h.id); if (f) Object.assign(h, f); }
export const FAR_ROADS = SNT.FAR_ROADS, JUNCTIONS = SNT.JUNCTIONS, GREENHOUSES = SNT.GREENHOUSES, BEDS_S = SNT.BEDS, BUSHES = SNT.BUSHES, DROPS = SNT.DROPS, BORDER = SNT.BORDER;
ROADS.push(...SNT.ROADS); FENCES.push(...SNT.FENCES); HOUSES.push(...SNT.HOUSES); TREES.push(...SNT.TREES); POLES.push(...SNT.POLES); WIRES.push(...SNT.WIRES);
for (const [i, c] of SNT.JUNCTIONS.entries()) if (![5, 7, 9].includes(i)) PADS.push({ c, r: [3.6, 3.6], az: 14, k: 'road' });
