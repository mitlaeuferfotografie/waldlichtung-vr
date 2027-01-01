// Rechnet die Bilder für den Gipfel vor: node werkzeug/gipfel/backen.mjs <Zielordner>, danach python werkzeug/gipfel/packen.py <Zielordner>
// Das Gelände kommt direkt aus index.html, damit Bild und Netz zusammenpassen.
import { readFileSync, writeFileSync } from 'node:fs';
const html = readFileSync( new URL( '../../index.html', import.meta.url ), 'utf8' ), out = process.argv[ 2 ], part = ( from, to ) => { const a = html.indexOf( from ), b = html.indexOf( to, a ); if ( a < 0 || b < 0 ) throw Error( 'nicht gefunden: ' + from ); return html.slice( a, b ); };
const line = from => part( from, '\n' ) + '\n';
const code = `
const LOW = false, M = { clamp: ( x, a, b ) => Math.min( b, Math.max( a, x ) ), lerp: ( a, b, t ) => a + ( b - a ) * t, degToRad: d => d * Math.PI / 180, smoothstep: ( x, a, b ) => { x = Math.min( 1, Math.max( 0, ( x - a ) / ( b - a ) ) ); return x * x * ( 3 - 2 * x ); } }, THREE = { MathUtils: M }, V3 = ( x, y, z ) => ( { x, y, z } );
` + line( 'const CLEARING' ) + part( 'function mulberry32', '\n}\n' ) + '\n}\n' + part( 'function naturalHeight', '\n}\n' ) + '\n}\n'
	+ part( 'const distant = ( () => {', '\tconst [ colTex' ) + line( '\tconst sample =' ) + 'return { sample, noise, at, R0, dr, da, NA, NR }; } )();\n'
	+ 'const S = M.smoothstep, L = M.lerp, { noise } = distant;\n' + line( '\tconst C = V3( - 207' ) + line( '\tconst at2' ) + part( '\t// --- Gelände', '\t// --- Rundumbild' ) + part( '\tconst woodAt', '\n\t};\n' ) + '\n\t};\n'
	+ 'return { distant, high, woodAt, noise, LAKE, C, S, L, M, mulberry32 };';
const { distant, high, woodAt, noise, LAKE, C, S, L, M, mulberry32 } = new Function( code )();

function rund( NA, NR ) {
	const D0 = 6, D1 = 3900, LOGD = Math.log( D1 / D0 );
	const col = new Uint8Array( NA * NR * 4 ), nor = new Uint8Array( NA * NR * 4 ), H = new Float32Array( NA * NR ), sinA = new Float32Array( NA ), cosA = new Float32Array( NA );
	for ( let i = 0; i < NA; i ++ ) { const a = ( i + 0.5 ) / NA * Math.PI * 2; sinA[ i ] = Math.sin( a ); cosA[ i ] = Math.cos( a ); }
	const ring = j => D0 * Math.exp( ( j + 0.5 ) / NR * LOGD );
	for ( let j = 0; j < NR; j ++ ) { const d = ring( j ); for ( let i = 0; i < NA; i ++ ) H[ j * NA + i ] = high( C.x + sinA[ i ] * d, C.z + cosA[ i ] * d ); }
	{
		const srgb = Uint8Array.from( { length: 1025 }, ( _, i ) => 255 * Math.pow( i / 1024, 1 / 2.2 ) ), put = v => srgb[ Math.round( M.clamp( v, 0, 1 ) * 1024 ) ];
		let c0 = 0, c1 = 0, c2 = 0;
		const lerp = ( r, g, b, t ) => { if ( t > 0 ) { c0 += ( r - c0 ) * t; c1 += ( g - c1 ) * t; c2 += ( b - c2 ) * t; } };
		const W = NA / 256;
		for ( let j = 0; j < NR; j ++ ) {
			const d = ring( j ), ju = Math.min( NR - 1, j + 1 ), jd = Math.max( 0, j - 1 ), span = ring( ju ) - ring( jd ), arc = 4 * Math.PI * d / NA;
			for ( let i = 0; i < NA; i ++ ) {
				const k = j * NA + i, y = H[ k ], sa = sinA[ i ], ca = cosA[ i ], E = o => H[ j * NA + ( i + o + NA ) % NA ];
				const gr = ( H[ ju * NA + i ] - H[ jd * NA + i ] ) / span, ga = ( E( 1 ) - E( - 1 ) ) / arc, l = 1 / Math.hypot( gr, ga, 1 ), ny = l;
				const wide = ( E( 2 * W ) + E( - 2 * W ) + E( 5 * W ) + E( - 5 * W ) ) / 4, ao = M.clamp( 0.86 + ( y - wide ) * 2.6 / ( d * 0.12 + 20 ), 0.38, 1 );
				const x = C.x + sa * d, z = C.z + ca * d, n1 = noise( x * 0.05, z * 0.05 ), n2 = noise( x * 0.35, z * 0.35 + y * 0.2 ), layer = 0.5 + 0.5 * Math.sin( y * 0.42 + n1 * 4 + x * 0.03 ), far = S( d, 480, 1100 );
				const hell = 0.6 + 0.4 * layer + 0.22 * n2;
				c0 = 0.27 * hell; c1 = 0.255 * hell; c2 = 0.235 * hell;
				lerp( 0.13 + 0.03 * n2, 0.145 + 0.02 * n2, 0.045, S( ny + n2 * 0.1, 0.5, 0.68 ) * ( 1 - S( y + n1 * 22, 150 + 90 * far, 180 + 110 * far ) ) * 0.9 ); // Almwiesen
				lerp( 0.03 + 0.014 * n2, 0.05 + 0.02 * n2, 0.02, woodAt( x, z, y, ny, d, n1, n2 ) ); // Bergwald
				lerp( 0.78, 0.83, 0.9, S( y + ( ny - 0.45 ) * 95 + n1 * 18 + n2 * 9 - 52 * Math.exp( - ( ( d / 75 ) ** 2 ) ) - 130 * far, 128, 146 ) ); // Schnee
				col[ k * 4 ] = put( c0 ); col[ k * 4 + 1 ] = put( c1 ); col[ k * 4 + 2 ] = put( c2 ); col[ k * 4 + 3 ] = 255;
				nor[ k * 4 ] = ( - gr * sa - ga * ca ) * l * 127.5 + 127.5; nor[ k * 4 + 1 ] = y <= LAKE.level + 0.01 ? 0 : ao * 255; nor[ k * 4 + 2 ] = ( - gr * ca + ga * sa ) * l * 127.5 + 127.5; nor[ k * 4 + 3 ] = 255;
			}
		}
	}
	return { col, nor };
}
function fels() {
	const N = 512, P = new Float32Array( N * N ), K = new Float32Array( N * N ), A = new Float32Array( N * N ), D = new Uint8Array( N * N * 4 ), r = mulberry32( 77 ), G = Float32Array.from( { length: 4096 }, () => r() * 6.283 );
		const g = ( X, Y, p, x, y ) => { const a = G[ ( ( X + p ) % p + ( ( Y + p ) % p ) * 61 + p * 7 ) & 4095 ]; return Math.cos( a ) * x + Math.sin( a ) * y; }, f = t => t * t * t * ( t * ( t * 6 - 15 ) + 10 );
		const per = ( x, y, p ) => { const X = Math.floor( x ), Y = Math.floor( y ), a = x - X, b = y - Y, u = f( a ), v = f( b ); return 1.5 * L( L( g( X, Y, p, a, b ), g( X + 1, Y, p, a - 1, b ), u ), L( g( X, Y + 1, p, a, b - 1 ), g( X + 1, Y + 1, p, a - 1, b - 1 ), u ), v ); };
		const pts = Array.from( { length: 9 }, () => [ r(), r(), r() ] );
		for ( let j = 0; j < N; j ++ ) for ( let i = 0; i < N; i ++ ) {
			const x = i / N, y = j / N, wx = x + 0.09 * per( x * 3, y * 3, 3 ) + 0.035 * per( x * 11, y * 11, 11 ), wy = y + 0.09 * per( x * 3 + 1, y * 3 + 2, 3 ) + 0.035 * per( x * 11 + 4, y * 11 + 7, 11 );
			let d1 = 9, d2 = 9, id = 0;
			for ( const p of pts ) { let a = Math.abs( wx - p[ 0 ] ), b = Math.abs( wy - p[ 1 ] ); a = Math.min( a, Math.abs( 1 - a ) ); b = Math.min( b, Math.abs( 1 - b ) ); const d = Math.sqrt( a * a + b * b * 1.7 ); if ( d < d1 ) { d2 = d1; d1 = d; id = p[ 2 ]; } else if ( d < d2 ) d2 = d; }
			const crack = 1 - ( 1 - S( d2 - d1, 0.002, 0.022 ) ) * S( per( x * 4 + 2, y * 4, 4 ), - 0.25, 0.3 ), band = per( x * 2 + 0.6 * per( x * 3, y * 3, 3 ), y * 14, 2 ) * 0.5; // Risse laufen aus; Schichten liegen quer
			let h = 0, amp = 0.5; for ( const p of [ 3, 7, 15, 32, 67 ] ) { h += amp * ( 1 - 2 * Math.abs( per( x * p, y * p, p ) ) ); amp *= 0.58; }
			A[ j * N + i ] = crack; P[ j * N + i ] = 0.62 * h + 0.3 * id + 0.3 * crack + 0.2 * band; K[ j * N + i ] = 0.42 + 0.5 * h + 0.3 * band;
		}
		for ( let j = 0; j < N; j ++ ) for ( let i = 0; i < N; i ++ ) {
			const k = N / 512, sx = ( P[ j * N + ( i + 1 ) % N ] - P[ j * N + ( i + N - 1 ) % N ] ) * k, sy = ( P[ ( j + 1 ) % N * N + i ] - P[ ( j + N - 1 ) % N * N + i ] ) * k;
			D.set( [ 127.5 - sx * 420, 127.5 - sy * 420, K[ j * N + i ] * 255 * ( 0.35 + 0.65 * A[ j * N + i ] ), 255 ].map( v => M.clamp( v, 0, 255 ) ), ( j * N + i ) * 4 );
		}
	return D;
}
function berge() { // die Berge, wie man sie von der Lichtung aus sieht
	const { noise, at, R0, dr, da, NA, NR } = distant;
	const col = new Uint8Array( NA * NR * 4 ), nor = new Uint8Array( NA * NR * 4 );
	const srgb = v => 255 * Math.pow( M.clamp( v, 0, 1 ), 1 / 2.2 );
	const W = NA / 256;
	let c0 = 0, c1 = 0, c2 = 0;
	const lerp = ( r, g, b, t ) => { c0 += ( r - c0 ) * t; c1 += ( g - c1 ) * t; c2 += ( b - c2 ) * t; };
	for ( let j = 0; j < NR; j ++ ) for ( let i = 0; i < NA; i ++ ) {
		const k = ( j * NA + i ) * 4, r = R0 + j * dr, sa = Math.sin( i * da ), ca = Math.cos( i * da ), y = at( i, j );
		const gr = ( at( i, j + 1 ) - at( i, j - 1 ) ) / ( 2 * dr ), ga = ( at( i + 1, j ) - at( i - 1, j ) ) / ( 2 * da * r ), l = 1 / Math.hypot( gr, ga, 1 );
		const nx = ( - gr * sa - ga * ca ) * l, ny = l, nz = ( - gr * ca + ga * sa ) * l;
		const near = ( at( i + 2 * W, j ) + at( i - 2 * W, j ) + at( i + 5 * W, j ) + at( i - 5 * W, j ) ) / 4, ao = M.clamp( 0.85 + ( y - near ) * 0.035, 0.35, 1 );
		const x = sa * r, z = ca * r, n1 = noise( x * 0.05, z * 0.05 ), n2 = noise( x * 0.35, z * 0.35 + y * 0.2 ), layer = 0.5 + 0.5 * Math.sin( y * 0.42 + n1 * 4 + x * 0.03 );
		c0 = 0.15 + 0.1 * layer + 0.05 * n2; c1 = 0.145 + 0.09 * layer + 0.05 * n2; c2 = 0.14 + 0.075 * layer + 0.05 * n2;
		lerp( 0.1, 0.13, 0.045, S( ny, 0.36, 0.52 ) * ( 1 - S( y + n1 * 22, 118, 146 ) ) * 0.85 ); // Almwiesen
		lerp( 0.028 + 0.012 * n2, 0.05 + 0.02 * n2, 0.022, S( ny + n2 * 0.12, 0.26, 0.36 ) * ( 1 - S( y + n1 * 26 + n2 * 14, 78, 100 ) ) ); // Bergwald
		lerp( 0.8, 0.85, 0.92, S( y + ( ny - 0.45 ) * 95 + n1 * 18 + n2 * 9, 128, 146 ) ); // Schnee, an steilen Wänden weniger
		col[ k ] = srgb( c0 ); col[ k + 1 ] = srgb( c1 ); col[ k + 2 ] = srgb( c2 ); col[ k + 3 ] = 255;
		nor[ k ] = nx * 127.5 + 127.5; nor[ k + 1 ] = ao * 255; nor[ k + 2 ] = nz * 127.5 + 127.5; nor[ k + 3 ] = 255;
	}
	return { col, nor };
}
function sterne() { // Milchstraße
	const W = 2048, H = 256, data = new Uint8Array( W * H * 4 ), r = mulberry32( 4711 ), T = new Float32Array( 4096 ).map( () => r() );
	const val = ( x, y, per ) => { const i = Math.floor( x ), j = Math.floor( y ), f = x - i, g = y - j, u = f * f * ( 3 - 2 * f ), v = g * g * ( 3 - 2 * g ), at = ( a, b ) => T[ ( ( ( a % per ) + per ) % per * 131 + ( b + 64 ) * 977 ) & 4095 ]; return ( at( i, j ) * ( 1 - u ) + at( i + 1, j ) * u ) * ( 1 - v ) + ( at( i, j + 1 ) * ( 1 - u ) + at( i + 1, j + 1 ) * u ) * v; };
	const fbm = ( x, y, p, n ) => { let s = 0, a = 0.5; for ( let i = 0; i < n; i ++ ) { s += a * val( x, y, p ); x = x * 2; y = y * 2 + 17; p *= 2; a *= 0.5; } return s; };
	for ( let j = 0; j < H; j ++ ) for ( let i = 0; i < W; i ++ ) {
		const l = i / W, b = ( j / ( H - 1 ) - 0.5 ) * 80, core = Math.exp( - ( ( ( l - 0.5 ) / 0.13 ) ** 2 ) ), n = fbm( l * 24, b * 0.075 + 9, 24, 5 ), n2 = fbm( l * 40 + n * 2, b * 0.13 + 30, 40, 4 );
		const wide = 9 + 9 * core + 6 * ( n - 0.5 ), band = Math.exp( - ( ( b / wide ) ** 2 ) ), rift = Math.exp( - ( ( ( b - 1.5 - 9 * ( n2 - 0.5 ) ) / ( 2.2 + 2.5 * core ) ) ** 2 ) ) * Math.min( 1, Math.max( 0, n2 * 3 - 0.9 ) ); // dunkle Staubwolken in der Mitte
		let v = band * ( 0.35 + 0.95 * core ) * ( 0.35 + 1.35 * n ) * ( 1 - 0.78 * rift );
		v *= Math.min( 1, ( 40 - Math.abs( b ) ) / 10 );
		data.set( [ 255 * Math.min( 1, v * ( 0.92 + 0.2 * core ) ), 255 * Math.min( 1, v * 0.92 ), 255 * Math.min( 1, v * ( 1.08 - 0.3 * core ) ), 255 ], ( j * W + i ) * 4 );
	}
	return data;
}
writeFileSync( out + '/sterne.raw', sterne() );
const b = berge(); writeFileSync( out + '/berge.raw', b.col ); writeFileSync( out + '/berge_n.raw', b.nor );
const { col, nor } = rund( 4096, 1600 );
writeFileSync( out + '/gipfel.raw', col ); writeFileSync( out + '/gipfel_n.raw', nor ); writeFileSync( out + '/gipfel_fels.raw', fels() );
