// Rechnet die Bilder für den Gipfel vor: node werkzeug/gipfel/backen.mjs <Zielordner>, danach python werkzeug/gipfel/packen.py <Zielordner>
// Das Gelände kommt direkt aus index.html, damit Bild und Netz zusammenpassen. Darauf regnet es dann: Millionen Tropfen graben Rinnen und Rippen
// hinein (erode), nach denen sich Schnee, Fels, Schutt und Wald richten. Dritter Parameter: nur ein Teil (berge, gipfel, fels, sterne).
import { readFileSync, writeFileSync } from 'node:fs';
const html = readFileSync( new URL( '../../index.html', import.meta.url ), 'utf8' ), out = process.argv[ 2 ], part = ( from, to ) => { const a = html.indexOf( from ), b = html.indexOf( to, a ); if ( a < 0 || b < 0 ) throw Error( 'nicht gefunden: ' + from ); return html.slice( a, b ); };
const line = from => part( from, '\n' ) + '\n';
const code = `
const LOW = false, M = { clamp: ( x, a, b ) => Math.min( b, Math.max( a, x ) ), lerp: ( a, b, t ) => a + ( b - a ) * t, degToRad: d => d * Math.PI / 180, smoothstep: ( x, a, b ) => { x = Math.min( 1, Math.max( 0, ( x - a ) / ( b - a ) ) ); return x * x * ( 3 - 2 * x ); } }, THREE = { MathUtils: M }, V3 = ( x, y, z ) => ( { x, y, z } );
` + line( 'const CLEARING' ) + part( 'function mulberry32', '\n}\n' ) + '\n}\n' + part( 'function naturalHeight', '\n}\n' ) + '\n}\n'
	+ part( 'const distant = ( () => {', '\tconst [ colTex' ) + line( '\tconst sample =' ) + 'return { sample, noise, at, R0, dr, da, NA, NR }; } )();\n'
	+ 'const S = M.smoothstep, L = M.lerp, { noise } = distant;\n' + line( '\tconst C = V3( - 207' ) + line( '\tconst at2' ) + part( '\t// --- Gelände', '\t// --- Gratweg' ) + part( '\tconst woodAt', '\n\t};\n' ) + '\n\t};\n'
	+ 'return { distant, high, woodAt, noise, LAKE, C, S, L, M, mulberry32 };';
const { distant, high, woodAt, noise, LAKE, C, S, L, M, mulberry32 } = new Function( code )();

// Regen auf ein Höhenfeld (W x K, Maschenweite cell): jeder Tropfen läuft bergab, nimmt in Steilstücken Gestein mit und lässt es liegen, wo er langsamer wird
function erode( H, W, K, cell, wrap, drops, allowed ) {
	const r = mulberry32( 1234 ), k = 1 / ( cell * 90 ), F = new Float32Array( W * K ), h = new Float32Array( W * K ), R = 2, brush = [];
	for ( let i = 0; i < h.length; i ++ ) h[ i ] = H[ i ] * k;
	let sum = 0; for ( let b = - R; b <= R; b ++ ) for ( let a = - R; a <= R; a ++ ) { const w = Math.max( 0, 1 - Math.hypot( a, b ) / ( R + 0.5 ) ); if ( w ) { brush.push( [ a, b, w ] ); sum += w; } } brush.forEach( b => b[ 2 ] /= sum );
	for ( let n = 0; n < drops; n ++ ) {
		let x = r() * ( W - 1 ), y = 3 + r() * ( K - 8 ), dx = 0, dy = 0, v = 1, water = 1, load = 0; if ( ! allowed( Math.floor( x ), Math.floor( y ) ) ) continue;
		for ( let t = 0; t < 44; t ++ ) {
			const X = Math.floor( x ), Y = Math.floor( y ), a = x - X, b = y - Y, X1 = X + 1 < W ? X + 1 : wrap ? 0 : X, i00 = Y * W + X, i10 = Y * W + X1, i01 = i00 + W, i11 = i10 + W, h00 = h[ i00 ], h10 = h[ i10 ], h01 = h[ i01 ], h11 = h[ i11 ];
			const gx = ( h10 - h00 ) * ( 1 - b ) + ( h11 - h01 ) * b, gy = ( h01 - h00 ) * ( 1 - a ) + ( h11 - h10 ) * a, old = h00 * ( 1 - a ) * ( 1 - b ) + h10 * a * ( 1 - b ) + h01 * ( 1 - a ) * b + h11 * a * b;
			dx = dx * 0.06 - gx * 0.94; dy = dy * 0.06 - gy * 0.94; const l = Math.hypot( dx, dy ); if ( l < 1e-9 ) break; dx /= l; dy /= l;
			x += dx; y += dy; if ( wrap ) x = ( x + W ) % W; if ( x < 2 && ! wrap || x > W - 4 && ! wrap || y < 3 || y > K - 5 ) break; if ( x >= W ) x = 0;
			const U = Math.floor( x ), V = Math.floor( y ), c = x - U, d = y - V, U1 = U + 1 < W ? U + 1 : wrap ? 0 : U, now = ( h[ V * W + U ] * ( 1 - c ) + h[ V * W + U1 ] * c ) * ( 1 - d ) + ( h[ ( V + 1 ) * W + U ] * ( 1 - c ) + h[ ( V + 1 ) * W + U1 ] * c ) * d, step = now - old;
			if ( ! allowed( U, V ) ) break;
			F[ i00 ] += water;
			const cap = Math.max( - step * v * water * 4, 0.0008 );
			if ( load > cap || step > 0 ) { const q = step > 0 ? Math.min( step, load ) : ( load - cap ) * 0.3; load -= q; h[ i00 ] += q * ( 1 - a ) * ( 1 - b ); h[ i10 ] += q * a * ( 1 - b ); h[ i01 ] += q * ( 1 - a ) * b; h[ i11 ] += q * a * b; }
			else { const q = Math.min( ( cap - load ) * 0.3, - step ); for ( const [ p, s, w ] of brush ) { let e = X + p; if ( wrap ) e = ( e + W ) % W; else if ( e < 0 || e >= W ) continue; h[ ( Y + s ) * W + e ] -= q * w; } load += q; }
			v = Math.sqrt( Math.max( 0, v * v - step * 4 ) ); water *= 0.985;
		}
	}
	for ( let i = 0; i < h.length; i ++ ) h[ i ] /= k;
	return { h, F };
}
const weich = ( H, W, K, R, wrap ) => { // gleitendes Mittel in beide Richtungen, zweimal
	let A = H; const B = new Float32Array( W * K ), D = new Float32Array( W * K ), q = 1 / ( 2 * R + 1 );
	for ( let n = 0; n < 2; n ++ ) {
		const ix = i => wrap ? ( i + W ) % W : Math.min( W - 1, Math.max( 0, i ) ), iy = j => Math.min( K - 1, Math.max( 0, j ) );
		for ( let j = 0; j < K; j ++ ) { let s = 0; for ( let i = - R; i <= R; i ++ ) s += A[ j * W + ix( i ) ]; for ( let i = 0; i < W; i ++ ) { B[ j * W + i ] = s * q; s += A[ j * W + ix( i + R + 1 ) ] - A[ j * W + ix( i - R ) ]; } }
		for ( let i = 0; i < W; i ++ ) { let s = 0; for ( let j = - R; j <= R; j ++ ) s += B[ iy( j ) * W + i ]; for ( let j = 0; j < K; j ++ ) { D[ j * W + i ] = s * q; s += B[ iy( j + R + 1 ) * W + i ] - B[ iy( j - R ) * W + i ]; } }
		A = D;
	}
	return D;
};
const brechen = ( h, base, W, K, wrap, rule ) => { // rule( Punkt ) = [ höchstens so viel höher, höchstens so viel tiefer als die große Form, so weit dürfen Nadeln über ihre Umgebung ragen ]
	for ( let i = 0; i < h.length; i ++ ) { const d = h[ i ] - base[ i ], l = rule( i )[ d > 0 ? 0 : 1 ]; h[ i ] = base[ i ] + l * Math.tanh( d / l ); }
	const m = weich( h, W, K, 3, wrap ); for ( let i = 0; i < h.length; i ++ ) { const d = h[ i ] - m[ i ], t = rule( i )[ 2 ]; if ( d > 0 ) h[ i ] = m[ i ] + t * Math.tanh( d / t ); }
};
const klippen = ( x, z, size ) => { let s = 0, a = 1, f = 1 / size; for ( let o = 0; o < 4; o ++ ) { const n = 1 - Math.abs( noise( x * f + o * 31, z * f - o * 13 ) ); s += a * ( n * n - 0.55 ); a *= 0.52; f *= 2.13; } return s * size * 0.17; }; // kleine Zacken, an denen der Regen ansetzt
const srgb = Uint8Array.from( { length: 1025 }, ( _, i ) => 255 * Math.pow( i / 1024, 1 / 2.2 ) ), put = v => srgb[ Math.round( M.clamp( v, 0, 1 ) * 1024 ) ];
let c0 = 0, c1 = 0, c2 = 0;
const lerp = ( r, g, b, t ) => { if ( t > 0 ) { c0 += ( r - c0 ) * t; c1 += ( g - c1 ) * t; c2 += ( b - c2 ) * t; } };
// Fels und Schnee für beide Ansichten. g = Maßstab (1 = echte Größe), rinne 0–1, kuppe: >0 auf Rippen, <0 in Mulden
const gestein = ( x, y, z, ny, n1, n2, rinne, kuppe, g ) => {
	const band = 0.5 + 0.5 * Math.sin( y * 0.11 * g + n1 * 3 + x * 0.012 * g ), fein = 0.5 + 0.5 * Math.sin( y * 0.47 * g + n1 * 5 + n2 ), hell = 0.62 + 0.2 * band + 0.16 * fein + 0.2 * n2 + 0.3 * M.clamp( kuppe, - 1, 1 ), warm = 0.5 + 0.5 * noise( x * 0.006 * g + 7, z * 0.006 * g );
	c0 = ( 0.2 + 0.035 * warm ) * hell; c1 = ( 0.193 + 0.015 * warm ) * hell; c2 = ( 0.19 - 0.02 * warm ) * hell;
	lerp( 0.3, 0.285, 0.265, rinne * S( ny, 0.5, 0.75 ) * 0.7 ); // Schutt in den Rinnen
};
const schnee = ( over, ny, kuppe, rinne, n1, n2 ) => S( over + n1 * 26 + n2 * 9 - kuppe * 34 + rinne * 30, - 10, 14 ) * S( ny + rinne * 0.1 - kuppe * 0.06 + n2 * 0.04 + M.clamp( over, 0, 260 ) * 0.0006, 0.42, 0.56 );

// Netz in Ringen: je Punkt Höhe (int16) und wie weit er auf seinem Strahl verschoben ist (int8, 127 = halber Ringabstand). Liegt zwischen zwei Ringen ein Grat,
// rückt der Punkt genau darauf; sonst schneidet das Netz die Zacken ab und der Umriss wird glatt
function netz( parts, height, scale ) {
	const hs = [], vs = []; let last = null;
	for ( const { n, rings, off = 0 } of parts ) { let rowOut = null; rings.forEach( ( d, j ) => {
		const row = [];
		for ( let i = 0; i < n; i ++ ) {
			const a = ( i + off ) / n * Math.PI * 2, sa = Math.sin( a ), ca = Math.cos( a ), edge = j === 0 || j === rings.length - 1, span = edge ? 0 : ( rings[ j + 1 ] - rings[ j - 1 ] ) / 4; let y = height( sa * d, ca * d ), best = 0;
			if ( span > 0.5 ) { const t = [ - 1, - 0.75, - 0.5, - 0.25, 0, 0.25, 0.5, 0.75, 1 ].map( q => q ? height( sa * ( d + q * span ), ca * ( d + q * span ) ) : y ); let k = 4; t.forEach( ( v, q ) => { if ( v > t[ k ] ) k = q; } ); if ( k > 0 && k < 8 ) { y = t[ k ]; best = ( k - 4 ) / 4; } }
			row.push( y ); vs.push( Math.round( best * 127 ) );
		}
		if ( j === 0 && last && last.length * 2 === n ) for ( let i = 0; i < n; i ++ ) row[ i ] = i % 2 ? ( last[ ( i - 1 ) / 2 ] + last[ ( i + 1 ) / 2 % last.length ] ) / 2 : last[ i / 2 ]; // Naht zwischen grobem und feinem Netz
		rowOut = row; hs.push( ...row );
	} ); last = rowOut; }
	return Buffer.concat( [ Buffer.from( Int16Array.from( hs, v => Math.round( v * scale ) ).buffer ), Buffer.from( Int8Array.from( vs ).buffer ) ] );
}
const ringe = ( a, b, n ) => Array.from( { length: n + 1 }, ( _, j ) => a * Math.pow( b / a, j / n ) );

function rund( NA, NR ) {
	const D0 = 6, D1 = 3900, LOGD = Math.log( D1 / D0 );
	const col = new Uint8Array( NA * NR * 4 ), nor = new Uint8Array( NA * NR * 4 ), H = new Float32Array( NA * NR ), sinA = new Float32Array( NA ), cosA = new Float32Array( NA );
	for ( let i = 0; i < NA; i ++ ) { const a = ( i + 0.5 ) / NA * Math.PI * 2; sinA[ i ] = Math.sin( a ); cosA[ i ] = Math.cos( a ); }
	const ring = j => D0 * Math.exp( Math.pow( ( j + 0.5 ) / NR, 1 / 2.2 ) * LOGD ); // wie vOf in index.html: die meisten Zeilen für die fernen Wände
	// gleichmäßiges Gitter für den Regen
	const hoch = ( d, y ) => S( y, 112, 140 ) * S( d, 110, 200 ), zacken = ( d, y ) => Math.max( S( d, 600, 760 ), hoch( d, y ) ), malen = ( d, y ) => Math.max( S( d, 390, 620 ), hoch( d, y ) ); // wo die Form selbst zackig wird (nicht, wo Bäume stehen) und wo nur das Bild
	const N = 2400, cell = 2 * 3920 / N, base = new Float32Array( N * N ), raw = new Float32Array( N * N );
	for ( let j = 0; j < N; j ++ ) for ( let i = 0; i < N; i ++ ) {
		const u = ( i + 0.5 - N / 2 ) * cell, v = ( j + 0.5 - N / 2 ) * cell, d = Math.hypot( u, v ), x = C.x + u, z = C.z + v, y = high( x, z ), k = j * N + i; base[ k ] = y;
		raw[ k ] = y + ( y > LAKE.level + 0.02 ? ( klippen( x, z, 150 ) * ( 0.25 + 0.75 * S( y, - 40, 130 ) + 0.2 * S( y, 150, 320 ) ) + klippen( x + 900, z, 340 ) * 0.55 * S( y, 120, 300 ) ) * Math.max( S( d, 420, 800 ), hoch( d, y ) * 0.6 ) * S( y, LAKE.level, LAKE.level + 25 ) : 0 );
	}
	const { h, F } = erode( raw, N, N, cell, false, N * N * 1.1, ( i, j ) => base[ j * N + i ] > LAKE.level + 0.02 && ( Math.hypot( i - N / 2, j - N / 2 ) * cell > 380 || base[ j * N + i ] > 104 && Math.hypot( i - N / 2, j - N / 2 ) * cell > 105 ) );
	const ferne = [ 42, 24, 6 ], naehe = [ 9, 8, 30 ]; brechen( h, base, N, N, false, k => Math.hypot( k % N - N / 2, Math.floor( k / N ) - N / 2 ) * cell > 620 ? ferne : naehe );
	const s1 = weich( h, N, N, 2 ), s2 = weich( h, N, N, 9 ), s3 = weich( h, N, N, 32 ), flow = weich( F, N, N, 1 );
	const diff = h.map( ( v, k ) => v - base[ k ] );
	const pick = ( A, u, v ) => { u = u / cell + N / 2 - 0.5; v = v / cell + N / 2 - 0.5; const i = Math.min( N - 2, Math.max( 0, Math.floor( u ) ) ), j = Math.min( N - 2, Math.max( 0, Math.floor( v ) ) ), a = u - i, b = v - j, k = j * N + i; return ( A[ k ] * ( 1 - a ) + A[ k + 1 ] * a ) * ( 1 - b ) + ( A[ k + N ] * ( 1 - a ) + A[ k + N + 1 ] * a ) * b; };
	const w3 = t => [ ( 1 - t ) ** 3 / 6, ( 3 * t ** 3 - 6 * t * t + 4 ) / 6, ( - 3 * t ** 3 + 3 * t * t + 3 * t + 1 ) / 6, t ** 3 / 6 ];
	const rund3 = ( A, u, v ) => { u = u / cell + N / 2 - 0.5; v = v / cell + N / 2 - 0.5; const i = Math.min( N - 3, Math.max( 1, Math.floor( u ) ) ), j = Math.min( N - 3, Math.max( 1, Math.floor( v ) ) ), a = w3( u - i ), b = w3( v - j ); let s = 0; for ( let q = 0; q < 4; q ++ ) for ( let p = 0; p < 4; p ++ ) s += a[ p ] * b[ q ] * A[ ( j + q - 1 ) * N + i + p - 1 ]; return s; };
	const form = ( u, v, wo ) => { const d = Math.hypot( u, v ), y = high( C.x + u, C.z + v ), t = wo( d, y ); return t ? y + t * rund3( diff, u, v ) : y; };
	for ( let j = 0; j < NR; j ++ ) { const d = ring( j ); for ( let i = 0; i < NA; i ++ ) H[ j * NA + i ] = form( sinA[ i ] * d, cosA[ i ] * d, malen ); }
	writeFileSync( out + '/gipfel.bin', netz( [ { n: 576, rings: ringe( 43, 600, 74 ) }, { n: 1152, rings: ringe( 600, D1, 64 ) } ], ( u, v ) => form( u, v, zacken ), 40 ) );
	const W = NA / 256;
	for ( let j = 0; j < NR; j ++ ) {
		const d = ring( j ), ju = Math.min( NR - 1, j + 1 ), jd = Math.max( 0, j - 1 ), span = ring( ju ) - ring( jd ), arc = 4 * Math.PI * d / NA;
		for ( let i = 0; i < NA; i ++ ) {
			const k = j * NA + i, sa = sinA[ i ], ca = cosA[ i ], E = o => H[ j * NA + ( i + o + NA ) % NA ], u = sa * d, v = ca * d, x = C.x + u, z = C.z + v, y = H[ k ], y0 = high( x, z ), see = y0 <= LAKE.level + 0.01, fern = malen( d, y0 );
			const gr = ( H[ ju * NA + i ] - H[ jd * NA + i ] ) / span, ga = ( E( 1 ) - E( - 1 ) ) / arc, l = 1 / Math.hypot( gr, ga, 1 ), ny = l;
			const wide = ( E( 2 * W ) + E( - 2 * W ) + E( 5 * W ) + E( - 5 * W ) ) / 4, nah = M.clamp( 0.86 + ( y - wide ) * 2.6 / ( d * 0.12 + 20 ), 0.38, 1 );
			const g1 = pick( s1, u, v ), k1 = ( g1 - pick( s2, u, v ) ) / 9 * fern, k2 = ( g1 - pick( s3, u, v ) ) / 42 * fern, kuppe = M.clamp( k1, - 1, 1 ), rinne = S( Math.log1p( pick( flow, u, v ) ), 1.5, 3.6 ) * fern;
			const ao = L( nah, M.clamp( 0.8 + 0.3 * M.clamp( k1, - 1.2, 1 ) + 0.34 * M.clamp( k2, - 1, 1 ), 0.3, 1 ), fern ), n1 = noise( x * 0.05, z * 0.05 ), n2 = noise( x * 0.35, z * 0.35 + y * 0.2 ), n0 = noise( x * 0.011, z * 0.011 ), zack = noise( x * 0.021 + 30, z * 0.021 ), far = S( d, 480, 1100 );
			gestein( x, y, z, ny, n1, n2, rinne, kuppe, 1 );
			lerp( 0.115 + 0.03 * n2, 0.135 + 0.02 * n2, 0.045, S( ny + n2 * 0.08 + kuppe * 0.1 - rinne * 0.1, 0.52, 0.7 ) * ( 1 - S( y + n1 * 22 + n0 * 30 - rinne * 30, 150 + 90 * far, 185 + 130 * far ) ) * 0.9 ); // Almwiesen ziehen sich auf den Rippen hinauf
			lerp( 0.026 + 0.012 * n2, 0.044 + 0.018 * n2, 0.02, woodAt( x + 55 * fern * ( zack + 0.5 * n1 ), z + 55 * fern * ( noise( z * 0.021, x * 0.021 + 30 ) - 0.5 * n1 ), y + ( rinne * 42 - kuppe * 22 + n0 * 26 ) * fern, ny + ( kuppe * 0.06 - rinne * 0.05 ) * fern, d, n1, n2 ) ); // Bergwald, an Lawinenrinnen unterbrochen
			lerp( 0.8, 0.845, 0.91, L( S( y + ( ny - 0.45 ) * 95 + n1 * 18 + n2 * 9 + ( rinne * 24 - kuppe * 24 ) * fern - 52 * Math.exp( - ( ( d / 75 ) ** 2 ) ), 128, 146 ), schnee( y + n0 * 40 - 265, ny, kuppe, rinne, n1, n2 ), S( d, 480, 900 ) ) ); // Schnee
			col[ k * 4 ] = put( c0 ); col[ k * 4 + 1 ] = put( c1 ); col[ k * 4 + 2 ] = put( c2 ); col[ k * 4 + 3 ] = 255;
			nor[ k * 4 ] = ( - gr * sa - ga * ca ) * l * 127.5 + 127.5; nor[ k * 4 + 1 ] = see ? 0 : ao * 255; nor[ k * 4 + 2 ] = ( - gr * ca + ga * sa ) * l * 127.5 + 127.5; nor[ k * 4 + 3 ] = 255;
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
function berge() { // die Berge, wie man sie von der Lichtung aus sieht; etwa ein Zehntel der echten Größe
	const { noise, at, sample, R0, dr, da } = distant, W = 4096, K = 640, D = 2 * Math.PI / W, e = dr * 319 / K, cell = 0.32;
	const A = new Float32Array( W * K ), raw = new Float32Array( W * K ), RR = j => R0 + ( ( j + 0.5 ) * 320 / K - 0.5 ) * dr, AA = i => ( ( i + 0.5 ) / W - 0.5 / 2048 ) * 2 * Math.PI;
	for ( let j = 0; j < K; j ++ ) for ( let i = 0; i < W; i ++ ) { const r = RR( j ), a = AA( i ), x = Math.sin( a ) * r, z = Math.cos( a ) * r, y = sample( x, z ); A[ j * W + i ] = y; raw[ j * W + i ] = y + klippen( x, z, 15 ) * ( 0.2 + 0.8 * S( y, 25, 95 ) + 0.5 * S( y, 105, 160 ) ) + klippen( x + 90, z, 36 ) * 0.5 * S( y, 95, 150 ); }
	const { h, F } = erode( raw, W, K, cell, true, W * K * 1.1, () => true ); { const r = [ 6, 5, 3.5 ]; brechen( h, A, W, K, true, () => r ); }
	const s1 = weich( h, W, K, 1, true ), s2 = weich( h, W, K, 8, true ), s3 = weich( h, W, K, 28, true ), flow = weich( F, W, K, 1, true );
	const mehr = ( x, z ) => { const y = sample( x, z ), t = S( y, 95, 122 ); if ( ! t ) return y; const a = ( Math.atan2( x, z ) / D + 0.5 * W / 2048 - 0.5 + W ) % W, b = M.clamp( ( ( Math.hypot( x, z ) - R0 ) / dr + 0.5 ) * K / 320 - 0.5, 0, K - 1.001 ), i = Math.floor( a ), j = Math.floor( b ), u = a - i, v = b - j, q = ( p, o ) => { const k = ( j + o ) * W + ( i + p ) % W; return h[ k ] - A[ k ]; }; return y + t * ( ( q( 0, 0 ) * ( 1 - u ) + q( 1, 0 ) * u ) * ( 1 - v ) + ( q( 0, 1 ) * ( 1 - u ) + q( 1, 1 ) * u ) * v ); };
	writeFileSync( out + '/berge.bin', netz( [ { n: 960, rings: Array.from( { length: 41 }, ( _, j ) => R0 + j / 40 * 319 * dr ) } ], mehr, 64 ) );
	const col = new Uint8Array( W * K * 4 ), nor = new Uint8Array( W * K * 4 );
	for ( let j = 0; j < K; j ++ ) for ( let i = 0; i < W; i ++ ) {
		const q = j * W + i, k = q * 4, r = RR( j ), a = AA( i ), sa = Math.sin( a ), ca = Math.cos( a ), x = sa * r, z = ca * r, y = h[ q ], ju = Math.min( K - 1, j + 1 ), jd = Math.max( 0, j - 1 );
		const gr = ( h[ ju * W + i ] - h[ jd * W + i ] ) / ( RR( ju ) - RR( jd ) ), ga = ( h[ j * W + ( i + 1 ) % W ] - h[ j * W + ( i + W - 1 ) % W ] ) / ( 2 * D * r ), l = 1 / Math.hypot( gr, ga, 1 ), ny = l;
		const k1 = ( s1[ q ] - s2[ q ] ) / 0.9, k2 = ( s1[ q ] - s3[ q ] ) / 3.6, kuppe = M.clamp( k1, - 1, 1 ), rinne = S( Math.log1p( flow[ q ] ), 1.5, 3.6 ), ao = M.clamp( 0.8 + 0.3 * M.clamp( k1, - 1.2, 1 ) + 0.34 * M.clamp( k2, - 1, 1 ), 0.3, 1 );
		const n1 = noise( x * 0.05, z * 0.05 ), n2 = noise( x * 0.9, z * 0.9 + y * 0.5 ), n0 = noise( x * 0.02, z * 0.02 );
		gestein( x, y, z, ny, n1, n2, rinne, kuppe, 7 );
		lerp( 0.1, 0.122, 0.045, S( ny + kuppe * 0.06 - rinne * 0.06, 0.38, 0.54 ) * ( 1 - S( y + n1 * 22 + n0 * 10 - rinne * 10, 112, 146 ) ) * 0.85 );
		lerp( 0.026 + 0.01 * n2, 0.046 + 0.018 * n2, 0.021, S( ny + n2 * 0.1 + kuppe * 0.05, 0.26, 0.38 ) * ( 1 - S( y + n1 * 22 + n2 * 10 + rinne * 12 - kuppe * 6, 74, 102 ) ) );
		lerp( 0.8, 0.85, 0.92, S( y + n1 * 16 + n2 * 5 - kuppe * 12 + rinne * 10 + n0 * 10, 126, 150 ) * S( ny + rinne * 0.08 - kuppe * 0.06 + n2 * 0.04 + M.clamp( y - 126, 0, 70 ) * 0.0016, 0.36, 0.5 ) );
		col[ k ] = put( c0 ); col[ k + 1 ] = put( c1 ); col[ k + 2 ] = put( c2 ); col[ k + 3 ] = 255;
		nor[ k ] = ( - gr * sa - ga * ca ) * l * 127.5 + 127.5; nor[ k + 1 ] = ao * 255; nor[ k + 2 ] = ( - gr * ca + ga * sa ) * l * 127.5 + 127.5; nor[ k + 3 ] = 255;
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
const nur = process.argv[ 3 ], will = n => ! nur || nur === n;
if ( will( 'sterne' ) ) writeFileSync( out + '/sterne.raw', sterne() );
if ( will( 'berge' ) ) { const b = berge(); writeFileSync( out + '/berge.raw', b.col ); writeFileSync( out + '/berge_n.raw', b.nor ); }
if ( will( 'gipfel' ) ) { const { col, nor } = rund( 4096, 1600 ); writeFileSync( out + '/gipfel.raw', col ); writeFileSync( out + '/gipfel_n.raw', nor ); }
if ( will( 'fels' ) ) writeFileSync( out + '/gipfel_fels.raw', fels() );
