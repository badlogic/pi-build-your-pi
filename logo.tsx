// The Pi Roam logo building itself (Home's intro, `intro-blocks.ts`, its smooth version: every block glides), then
// staying: `onBuilt` once its last moment shows. Drawn each animation frame.
// Its colors are the page's (its text, the brand's logo tokens), read from the canvas's style, so it follows the theme.

import { useEffect, useRef } from "react";
import {
	BOARD_H,
	BOARD_W,
	CELLS_PER_UNIT,
	finalMoment,
	lockup,
	type Moment,
	momentAt,
	type Palette,
	paintBlocks,
	ROAM_LETTERS,
} from "./intro-blocks.ts";

/** How much slower than Home's intro the logo builds: here it opens a walk-through, not the app. */
const PACE = 1.3;

/** The logo, played once on mount (shown built at once with reduced motion or `built`). */
export function Logo({
	className,
	built,
	onBuilt,
}: {
	readonly className: string;
	readonly built: boolean;
	readonly onBuilt: () => void;
}) {
	const canvas = useRef<HTMLCanvasElement>(null);
	const done = useRef(onBuilt);
	done.current = onBuilt;
	const startBuilt = useRef(built);
	useEffect(() => {
		const element = canvas.current;
		const ctx = element?.getContext("2d");
		if (element === null || ctx === null || ctx === undefined) return;
		const paint = framePainter(element, ctx);
		if (startBuilt.current || matchMedia("(prefers-reduced-motion: reduce)").matches) {
			paint(finalMoment());
			done.current();
			return;
		}
		const start = performance.now();
		let frame = 0;
		const tick = (now: number) => {
			const moment = momentAt((now - start) / PACE);
			if (moment === undefined) {
				paint(finalMoment());
				done.current();
				return;
			}
			paint(moment);
			frame = requestAnimationFrame(tick);
		};
		frame = requestAnimationFrame(tick);
		return () => cancelAnimationFrame(frame);
	}, []);
	return <canvas aria-label="Pi Roam" className={className} ref={canvas} role="img" />;
}

/** Paints frames on `element` at its size on screen, sharp on any pixel density, in the page's colors. */
function framePainter(element: HTMLCanvasElement, ctx: CanvasRenderingContext2D) {
	const letters = ROAM_LETTERS.map((d) => new Path2D(d));
	const { x, baseline } = lockup();
	return (moment: Moment) => {
		const style = getComputedStyle(element);
		const token = (name: string) => style.getPropertyValue(name).trim();
		const palette: Palette = {
			ink: style.color,
			blue: token("--semantic-color-logo-symbol-1"),
			coral: token("--semantic-color-logo-symbol-2"),
			yellow: token("--semantic-color-logo-symbol-3"),
			wordmark: token("--semantic-color-logo-wordmark"),
		};
		const ratio = devicePixelRatio || 1;
		// Sized only when the element's size changed: setting a canvas's size clears it and costs a frame's work.
		const width = Math.max(1, Math.round(element.clientWidth * ratio));
		const height = Math.max(1, Math.round((width * BOARD_H) / BOARD_W));
		if (element.width !== width) element.width = width;
		if (element.height !== height) element.height = height;
		const cell = width / BOARD_W;
		paintBlocks(ctx, moment.blocks, width, height, palette);
		if (moment.letters <= 0) return;
		ctx.save();
		ctx.translate(x * cell, baseline * cell);
		ctx.scale(cell * CELLS_PER_UNIT, cell * CELLS_PER_UNIT);
		ctx.fillStyle = palette.wordmark;
		letters.forEach((letter, index) => {
			ctx.globalAlpha = Math.min(1, Math.max(0, moment.letters - index));
			if (ctx.globalAlpha > 0) ctx.fill(letter);
		});
		ctx.restore();
	};
}
