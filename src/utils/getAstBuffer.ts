import type { ast } from '../rollup/types';
import {
	BUFFER_FORMAT_VERSION,
	BUFFER_FORMAT_VERSION_WORD_INDEX,
	BUFFER_INVENTORY_WORD_COUNT
} from './bufferInventory';
import { error, logInvalidAstBufferVersion } from './logs';

export type AstBuffer = Uint32Array & {
	convertFloat64: (this: AstBuffer, position: number) => number;
	convertString: (position: number) => string;
	lazyLists: Map<number, readonly any[]> | undefined;
	lazyNodes: Map<number, ast.AstNode> | undefined;
	lazyStrings: Map<number, string> | undefined;
};

export type AstBufferForWriting<T = Uint8Array | Buffer> = Uint32Array & AstBufferForWritingApi<T>;

interface AstBufferForWritingApi<T = Uint8Array | Buffer> {
	addSourcemapLocation: (start: number, end: number, isBlockStatement: boolean) => void;
	addStringToBuffer: (text: string, referencePosition: number) => AstBufferForWriting<T>;
	byteBuffer: T;
	position: number;
	reserve: (size: number) => AstBufferForWriting<T>;
	toOutput: () => T;
	writeFloat64: (value: number, wordPosition: number) => void;
}

// Buffers hold 32-bit words in host byte order. For words that represent
// strings, the four string bytes are packed LSB-first into the word, which on
// little-endian hosts leaves the raw encoded string bytes in memory while
// big-endian hosts need the byte order of each word reversed.
const isBigEndianHost = new Uint8Array(new Uint32Array([1]).buffer)[0] === 0;

const scratchFloat64 = new DataView(new ArrayBuffer(8));
let scratchStringBytes = new Uint8Array(0);

// String values with lone surrogates are stored as WTF-8, which UTF-8 decoders
// turn into U+FFFD and TextEncoder cannot produce
const utf8Decoder = new TextDecoder('utf-8', { ignoreBOM: true });
const utf8Encoder = new TextEncoder();

function decodeWtf8(bytes: Uint8Array): string {
	let decoded = '';
	let chunkStart = 0;
	for (let index = 0; index < bytes.length - 2; index++) {
		if (bytes[index] === 0xed && bytes[index + 1] >= 0xa0) {
			decoded +=
				utf8Decoder.decode(bytes.subarray(chunkStart, index)) +
				String.fromCharCode(0xd000 | ((bytes[index + 1] & 0x3f) << 6) | (bytes[index + 2] & 0x3f));
			index += 2;
			chunkStart = index + 1;
		}
	}
	return decoded + utf8Decoder.decode(bytes.subarray(chunkStart));
}

const restoreLoneSurrogates = (decoded: string, bytes: Uint8Array): string =>
	decoded.includes('\uFFFD') ? decodeWtf8(bytes) : decoded;

const surrogatePattern = /[\uD800-\uDFFF]/;

function encodeWtf8(text: string): Uint8Array {
	if (!surrogatePattern.test(text)) {
		return utf8Encoder.encode(text);
	}
	const bytes: number[] = [];
	for (const character of text) {
		const codePoint = character.codePointAt(0)!;
		if (codePoint >= 0xd800 && codePoint <= 0xdfff) {
			bytes.push(0xed, 0x80 | ((codePoint >> 6) & 0x3f), 0x80 | (codePoint & 0x3f));
		} else {
			bytes.push(...utf8Encoder.encode(character));
		}
	}
	return new Uint8Array(bytes);
}

const writeFloat64 = function (this: Uint32Array, value: number, wordPosition: number): void {
	scratchFloat64.setFloat64(0, value, true);
	this[wordPosition] = scratchFloat64.getUint32(0, true);
	this[wordPosition + 1] = scratchFloat64.getUint32(4, true);
};

function writeSourcemapLocation(
	sourcemapLocations: Uint32Array,
	start: number,
	end: number,
	isBlockStatement: boolean
): void {
	sourcemapLocations[start >> 5] |= 1 << (start & 31);
	sourcemapLocations[end >> 5] |= 1 << (end & 31);
	if (isBlockStatement && end > 0) {
		const index = end - 1;
		sourcemapLocations[index >> 5] |= 1 << (index & 31);
	}
}

function writeStringWordsBigEndian(
	buffer: AstBufferForWriting,
	byteBuffer: Uint8Array | Buffer,
	bytePosition: number,
	byteLength: number
): void {
	const firstWordPosition = bytePosition >> 2;
	const wordCount = (byteLength + 3) >> 2;
	for (let index = 0; index < wordCount; index++) {
		const offset = bytePosition + (index << 2);
		buffer[firstWordPosition + index] =
			byteBuffer[offset] |
			(byteBuffer[offset + 1] << 8) |
			(byteBuffer[offset + 2] << 16) |
			(byteBuffer[offset + 3] << 24);
	}
}

const expandPackedString = (array: Uint32Array, position: number, length: number): Uint8Array => {
	const paddedByteLength = ((length + 3) >> 2) << 2;
	if (scratchStringBytes.length < paddedByteLength) {
		scratchStringBytes = new Uint8Array(paddedByteLength);
	}
	const firstStringWord = position + 1;
	for (let index = 0; index < paddedByteLength >> 2; index++) {
		const word = array[firstStringWord + index];
		scratchStringBytes[index << 2] = word & 0xff;
		scratchStringBytes[(index << 2) + 1] = (word >>> 8) & 0xff;
		scratchStringBytes[(index << 2) + 2] = (word >>> 16) & 0xff;
		scratchStringBytes[(index << 2) + 3] = (word >>> 24) & 0xff;
	}
	return scratchStringBytes.subarray(0, length);
};

const decodePackedString = (array: Uint32Array, position: number, length: number): string => {
	const bytes = expandPackedString(array, position, length);
	return restoreLoneSurrogates(
		typeof Buffer !== 'undefined'
			? Buffer.from(bytes.buffer, bytes.byteOffset, bytes.length).toString('utf8')
			: utf8Decoder.decode(bytes),
		bytes
	);
};

const getAstBufferWords = (byteBuffer: Buffer | Uint8Array): Uint32Array => {
	// Create an aligned copy for misaligned views, e.g. buffers restored by
	// v8.deserialize, as a Uint32Array requires a 4-byte aligned offset
	const alignedByteBuffer = byteBuffer.byteOffset & 3 ? new Uint8Array(byteBuffer) : byteBuffer;
	return new Uint32Array(
		alignedByteBuffer.buffer,
		alignedByteBuffer.byteOffset,
		alignedByteBuffer.byteLength >> 2
	);
};

// A Uint8Array check that works across realms, unlike "instanceof", but still
// rejects other typed arrays and DataViews, which the buffer readers cannot
// decode.
const isByteView = (value: unknown): value is Uint8Array =>
	ArrayBuffer.isView(value) && Object.prototype.toString.call(value) === '[object Uint8Array]';

// Cached buffers are usually views into a larger pool at an unaligned offset,
// so the version is read without aligning, which would copy the whole buffer.
export function getAstBufferFormatVersion(
	byteBuffer: Buffer | Uint8Array | undefined
): number | undefined {
	const inventoryByteCount = BUFFER_INVENTORY_WORD_COUNT << 2;
	if (!isByteView(byteBuffer) || byteBuffer.byteLength < inventoryByteCount) {
		return undefined;
	}
	return new DataView(byteBuffer.buffer, byteBuffer.byteOffset, inventoryByteCount).getUint32(
		BUFFER_FORMAT_VERSION_WORD_INDEX << 2,
		!isBigEndianHost
	);
}

export function getAstBuffer(byteBuffer: Buffer | Uint8Array): AstBuffer {
	const array = getAstBufferWords(byteBuffer);
	const formatVersion = getAstBufferFormatVersion(byteBuffer);
	if (formatVersion !== BUFFER_FORMAT_VERSION) {
		error(logInvalidAstBufferVersion(formatVersion));
	}
	let convertString: (position: number) => string;
	if (isBigEndianHost) {
		convertString = position => decodePackedString(array, position, array[position]);
	} else if (typeof Buffer !== 'undefined' && byteBuffer instanceof Buffer) {
		convertString = position => {
			const length = array[position];
			const bytePosition = (position + 1) << 2;
			const decoded = byteBuffer.toString('utf8', bytePosition, bytePosition + length);
			return decoded.includes('\uFFFD')
				? decodeWtf8(byteBuffer.subarray(bytePosition, bytePosition + length))
				: decoded;
		};
	} else {
		convertString = position => {
			const length = array[position];
			const bytePosition = (position + 1) << 2;
			const bytes = byteBuffer.subarray(bytePosition, bytePosition + length);
			return restoreLoneSurrogates(utf8Decoder.decode(bytes), bytes);
		};
	}
	return Object.assign(array, {
		convertFloat64(this: AstBuffer, position: number) {
			scratchFloat64.setUint32(0, this[position], true);
			scratchFloat64.setUint32(4, this[position + 1], true);
			return scratchFloat64.getFloat64(0, true);
		},
		convertString,
		lazyLists: undefined,
		lazyNodes: undefined,
		lazyStrings: undefined
	});
}

export function createAstBufferUint8(
	uInt32Size: number,
	sourcemapLocations: Uint32Array
): AstBufferForWriting<Uint8Array> {
	const buffer = new Uint32Array(uInt32Size) as AstBufferForWriting<Uint8Array>;
	const byteBuffer = new Uint8Array(buffer.buffer);
	return Object.assign(buffer, {
		addSourcemapLocation(start, end, isBlockStatement) {
			writeSourcemapLocation(sourcemapLocations, start, end, isBlockStatement);
		},
		addStringToBuffer(text, referencePosition) {
			const insertPosition = buffer.position;
			buffer[referencePosition] = insertPosition;
			const encoded = encodeWtf8(text);
			const encodedByteLength = encoded.length;
			// Round up to the next 4-byte boundary, add 1 for the length
			const reservedSize = 1 + ((encodedByteLength + 3) >> 2);
			const extendedBuffer = buffer.reserve(reservedSize);
			extendedBuffer[insertPosition] = encodedByteLength;
			const stringBytePosition = (insertPosition + 1) << 2;
			extendedBuffer.byteBuffer.set(encoded, stringBytePosition);
			if (isBigEndianHost) {
				writeStringWordsBigEndian(
					extendedBuffer,
					extendedBuffer.byteBuffer,
					stringBytePosition,
					encodedByteLength
				);
			}
			return extendedBuffer;
		},
		byteBuffer,
		position: 0,
		reserve(size) {
			const newPosition = buffer.position + size;
			if (newPosition <= buffer.length) {
				buffer.position = newPosition;
				return buffer;
			}
			const newBuffer = createAstBufferUint8(newPosition * 2, sourcemapLocations);
			newBuffer.set(buffer);
			newBuffer.position = newPosition;
			return newBuffer;
		},
		toOutput() {
			const byteSize = buffer.position << 2;
			return byteBuffer.slice(0, byteSize);
		},
		writeFloat64
	} satisfies AstBufferForWritingApi<Uint8Array>);
}

export function createAstBufferNode(
	uInt32Size: number,
	sourcemapLocations: Uint32Array
): AstBufferForWriting<Buffer> {
	const buffer = new Uint32Array(uInt32Size) as AstBufferForWriting<Buffer>;
	const byteBuffer = Buffer.from(buffer.buffer);
	return Object.assign(buffer, {
		addSourcemapLocation(start, end, isBlockStatement) {
			writeSourcemapLocation(sourcemapLocations, start, end, isBlockStatement);
		},
		addStringToBuffer(text, referencePosition) {
			let extendedBuffer = buffer;
			const requiredSize = buffer.position + 1 + ((text.length * 3 + 3) >> 2);
			if (requiredSize > buffer.length) {
				// Reserve more space if needed
				extendedBuffer = createAstBufferNode(requiredSize * 2, sourcemapLocations);
				byteBuffer.copy(extendedBuffer.byteBuffer, 0, 0, buffer.position << 2);
				extendedBuffer.position = buffer.position;
			}
			const insertPosition = extendedBuffer.position;
			extendedBuffer[referencePosition] = insertPosition;
			const stringBytePosition = (insertPosition + 1) << 2;
			let encodedLength: number;
			if (surrogatePattern.test(text)) {
				const encoded = encodeWtf8(text);
				extendedBuffer.byteBuffer.set(encoded, stringBytePosition);
				encodedLength = encoded.length;
			} else {
				encodedLength = extendedBuffer.byteBuffer.write(text, stringBytePosition);
			}
			extendedBuffer[insertPosition] = encodedLength;
			if (isBigEndianHost) {
				writeStringWordsBigEndian(
					extendedBuffer,
					extendedBuffer.byteBuffer,
					stringBytePosition,
					encodedLength
				);
			}
			// Round up to the next 4-byte boundary
			extendedBuffer.position = (stringBytePosition + encodedLength + 3) >> 2;
			return extendedBuffer;
		},
		byteBuffer,
		position: 0,
		reserve(size) {
			const newPosition = buffer.position + size;
			if (newPosition <= buffer.length) {
				buffer.position = newPosition;
				return buffer;
			}
			const newBuffer = createAstBufferNode(newPosition * 2, sourcemapLocations);
			byteBuffer.copy(newBuffer.byteBuffer, 0, 0, buffer.position << 2);
			newBuffer.position = newPosition;
			return newBuffer;
		},
		toOutput() {
			const byteSize = buffer.position << 2;
			// The "slow" version will allocate exactly the needed size and is preferable
			// for long-term memory usage.
			const truncatedBuffer = Buffer.allocUnsafeSlow(byteSize);
			byteBuffer.copy(truncatedBuffer, 0, 0, byteSize);
			return truncatedBuffer;
		},
		writeFloat64
	} satisfies AstBufferForWritingApi<Buffer>);
}
