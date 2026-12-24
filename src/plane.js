// Moves points between the picture and the flat panel.
export function homography(p) { const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = p, a = x1 - x2, b = x3 - x2, c = x0 - x1 + x2 - x3, d = y1 - y2, e = y3 - y2, f = y0 - y1 + y2 - y3, z = a * e - b * d, G = (c * e - b * f) / z, h = (a * f - c * d) / z; return [x1 - x0 + G * x1, x3 - x0 + h * x3, x0, y1 - y0 + G * y1, y3 - y0 + h * y3, y0, G, h, 1]; }
export const inv = m => { const [a, b, c, d, e, f, G, h, i] = m; return [e * i - f * h, c * h - b * i, b * f - c * e, f * G - d * i, a * i - c * G, c * d - a * f, d * h - e * G, b * G - a * h, a * e - b * d]; };
export const map = (m, x, y) => { const w = m[6] * x + m[7] * y + m[8]; return [(m[0] * x + m[1] * y + m[2]) / w, (m[3] * x + m[4] * y + m[5]) / w]; };
