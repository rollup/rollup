function assetUrl(URL$1, __dirname, location) {
	return [URL$1, __dirname, location, new URL('logo.svg', import.meta.url).href];
}

function moduleUrl(__filename, location) {
	return [__filename, location, import.meta.url];
}

export { assetUrl, moduleUrl };
