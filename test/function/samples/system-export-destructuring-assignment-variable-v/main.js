export let v = 0;
export let other = 0;
({ v } = { v: 1 });
export const assignedValue = ([v, other] = [2, 3]);
