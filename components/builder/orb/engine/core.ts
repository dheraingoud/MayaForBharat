// Forked into MAYA from thinking-orbs by Jakub Antalik (MIT). See ./LICENSE.
export interface Dot {
    x: number;
    y: number;
    z: number;
    r: number;
    white: number;
    a?: number;
}
export type Projector = (x: number, y: number, z: number) => [
    number,
    number,
    number
];
export function hashD(a: number, b: number): number {
    const h = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453;
    return h - Math.floor(h);
}
export function fibDir(i: number, n: number): [
    number,
    number,
    number
] {
    const golden = Math.PI * (3 - Math.sqrt(5));
    const y = 1 - (2 * (i + 0.5)) / n;
    const rad = Math.sqrt(1 - y * y);
    const a = i * golden;
    return [rad * Math.cos(a), y, rad * Math.sin(a)];
}
export function angleDelta(a: number, b: number): number {
    return Math.atan2(Math.sin(a - b), Math.cos(a - b));
}
export function makeProj(yaw: number, tilt: number, cx: number, cy: number, scale: number): Projector {
    const st = Math.sin(tilt);
    const ct = Math.cos(tilt);
    const sy = Math.sin(yaw);
    const cyw = Math.cos(yaw);
    return (x, y, z) => {
        const x1 = x * cyw + z * sy;
        const z1 = -x * sy + z * cyw;
        const y1 = y * ct - z1 * st;
        const z2 = y * st + z1 * ct;
        return [cx + x1 * scale, cy - y1 * scale, z2];
    };
}
export function paint(ctx: CanvasRenderingContext2D, dots: Dot[], dark: boolean, rMin = 0.3): void {
    dots.sort((a, b) => a.z - b.z);
    for (const d of dots) {
        const alpha = d.a ?? 1;
        if (alpha < 0.02)
            continue;
        const w = Math.min(1, Math.max(0, d.white));
        const g = Math.round((dark ? 1 - w : w) * 255);
        ctx.fillStyle = `rgba(${g},${g},${g},${alpha})`;
        ctx.beginPath();
        ctx.arc(d.x, d.y, Math.max(rMin, d.r), 0, Math.PI * 2);
        ctx.fill();
    }
}
export function radiusScale(size: number, pow: number): number {
    return (size / 300) ** pow;
}
