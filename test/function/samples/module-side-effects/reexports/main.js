export { value1 } from './lib.js';
export { cycleValue };
import { cycleValue, Dot, DotAlias, Renamed } from './barrel.js';

export const plotResult = new Dot().plot();
export const aliasPlotResult = new DotAlias().plot();
export const renamedValue = Renamed;
