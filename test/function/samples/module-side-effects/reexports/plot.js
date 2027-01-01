import { Mark } from './mark.js';

export function plot(mark) {
	return `plot(${mark})`;
}

Mark.prototype.plot = function () {
	return plot(this);
};
