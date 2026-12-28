export function assetUrl(URL, __dirname, location) {
	return [URL, __dirname, location, ASSET_URL];
}

export function moduleUrl(__filename, location) {
	return [__filename, location, import.meta.url];
}
