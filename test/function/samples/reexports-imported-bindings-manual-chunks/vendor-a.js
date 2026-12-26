export let shared = 1;
export const onlyReexport = 2;
export const onlyImport = 4;

export function update() {
	shared++;
}
