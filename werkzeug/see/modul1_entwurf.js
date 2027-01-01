// ---------------------------------------------------------------------------
// Bergsee: der See, den man vom Gipfel aus sieht, in echter Größe ( 1,1 km lang ). Am unteren Ende eine Bucht mit Kiesstrand und Steg.
//   Rund um den See läuft ein feines Uferband mit eigenem Wasser; es liegt über dem groben Gelände der Ferne, das dort abgesenkt wird.
//   Gezeichnet wird das nur, solange man dort ist ( gipfel.zone = 'see' ). Koordinaten: th = Winkel um die Seemitte ( 0 = Bucht ),
//   e = Meter landeinwärts ab der Uferlinie, s = Meter am Ufer entlang ( von der Bucht aus nach rechts, Blick aufs Wasser )
// ---------------------------------------------------------------------------
const seeBild = await seeLader;
const bergsee = ( () => {
	const M = THREE.MathUtils, S = M.smoothstep, L = M.lerp, { noise } = distant, { LAKE, lakeAt, lit, air, fern, stein } = gipfel, LV = LAKE.level, { paint, stoff, stick, wood, holz } = klang.kit;
	const q0 = mulberry32( 9091 ), q = ( a, b ) => a + ( b - a ) * q0(), rnd = ( a, b ) => a + Math.random() * ( b - a );
	const O = V3( - Math.sin( 2.3 ), 0, - Math.cos( 2.3 ) ), T = V3( O.z, 0, - O.x ), F = O.clone().negate(), group = new THREE.Group(); group.visible = false; gipfel.group.add( group ); // O = landeinwärts, F = Blick aufs Wasser, T = rechts
	const eisig = () => season.now === 'winter', da = () => gipfel.zone === 'see' && place.now === 'gipfel';

	// --- Uferlinie
	const RN = 1440, RT = new Float32Array( RN ), KT = new Float32Array( RN );
	{
		const roh = new Float32Array( RN );
		for ( let i = 0; i < RN; i ++ ) { const a = i / RN * 2 * Math.PI, x = O.x * Math.cos( a ) + T.x * Math.sin( a ), z = O.z * Math.cos( a ) + T.z * Math.sin( a ); let r = 90; while ( r < 700 && lakeAt( LAKE.x + x * r, LAKE.z + z * r ) < 1 ) r += 6; let lo = r - 6, hi = r; for ( let n = 0; n < 7; n ++ ) { const m = ( lo + hi ) / 2; if ( lakeAt( LAKE.x + x * m, LAKE.z + z * m ) < 1 ) lo = m; else hi = m; } roh[ i ] = lo; }
		for ( let i = 0; i < RN; i ++ ) { let s = 0, n = 0; for ( let k = - 4; k <= 4; k ++ ) { const w = 5 - Math.abs( k ); s += roh[ ( i + k + RN ) % RN ] * w; n += w; } RT[ i ] = s / n; }
		for ( let i = 0; i < RN; i ++ ) { const d = ( RT[ ( i + 1 ) % RN ] - RT[ ( i + RN - 1 ) % RN ] ) / ( 4 * Math.PI / RN ); KT[ i ] = 1 / Math.hypot( 1, d / RT[ i ] ); }
	}
	const tab = ( A, th ) => { const f = ( th / ( 2 * Math.PI ) % 1 + 1 ) % 1 * RN, i = Math.floor( f ), k = f - i; return A[ i % RN ] * ( 1 - k ) + A[ ( i + 1 ) % RN ] * k; }, R0 = RT[ 0 ];
	const ort = ( th, e, out = {} ) => { const r = tab( RT, th ) + e / tab( KT, th ), c = Math.cos( th ) * r, s = Math.sin( th ) * r; out.x = LAKE.x + O.x * c + T.x * s; out.z = LAKE.z + O.z * c + T.z * s; return out; };
	const P = { th: 0, e: 0, s: 0 }, wo = ( x, z, out = P ) => { const dx = x - LAKE.x, dz = z - LAKE.z; out.th = Math.atan2( dx * T.x + dz * T.z, dx * O.x + dz * O.z ); out.e = ( Math.hypot( dx, dz ) - tab( RT, out.th ) ) * tab( KT, out.th ); out.s = out.th * R0; return out; };
	const bucht = s => 1 - S( Math.abs( s ), 19, 34 );

	// --- Höhe des groben Geländes als Raster, damit das feine Ufer genau anschließt; zugleich wird das grobe unter dem Ufer abgesenkt
	const GN = 264, GC = 5, gx = LAKE.x - GN * GC / 2, gz = LAKE.z - GN * GC / 2, G = new Float32Array( GN * GN ).fill( LV );
	for ( const g of fern.geos ) {
		const p = g.attributes.position.array, I = g.index.array, N = p.length / 3, senk = new Float32Array( N );
		for ( let i = 0; i < N; i ++ ) { const x = p[ i * 3 ], z = p[ i * 3 + 2 ]; if ( Math.abs( x - LAKE.x ) < 700 && Math.abs( z - LAKE.z ) < 700 ) senk[ i ] = 14 * ( 1 - S( wo( x, z ).e, 40, 50 ) ); }
		g.setAttribute( 'aSenk', new THREE.BufferAttribute( senk, 1 ) );
		for ( let k = 0; k < I.length; k += 3 ) {
			const a = I[ k ] * 3, b = I[ k + 1 ] * 3, c = I[ k + 2 ] * 3, ax = ( p[ a ] - gx ) / GC, az = ( p[ a + 2 ] - gz ) / GC, bx = ( p[ b ] - gx ) / GC, bz = ( p[ b + 2 ] - gz ) / GC, cx = ( p[ c ] - gx ) / GC, cz = ( p[ c + 2 ] - gz ) / GC;
			const i0 = Math.max( 0, Math.ceil( Math.min( ax, bx, cx ) ) ), i1 = Math.min( GN - 1, Math.floor( Math.max( ax, bx, cx ) ) ), j0 = Math.max( 0, Math.ceil( Math.min( az, bz, cz ) ) ), j1 = Math.min( GN - 1, Math.floor( Math.max( az, bz, cz ) ) ); if ( i0 > i1 || j0 > j1 ) continue;
			const D = ( bz - cz ) * ( ax - cx ) + ( cx - bx ) * ( az - cz ); if ( Math.abs( D ) < 1e-9 ) continue;
			for ( let j = j0; j <= j1; j ++ ) for ( let i = i0; i <= i1; i ++ ) { const u = ( ( bz - cz ) * ( i - cx ) + ( cx - bx ) * ( j - cz ) ) / D, v = ( ( cz - az ) * ( i - cx ) + ( ax - cx ) * ( j - cz ) ) / D, w = 1 - u - v; if ( u > - 0.01 && v > - 0.01 && w > - 0.01 ) G[ j * GN + i ] = u * p[ a + 1 ] + v * p[ b + 1 ] + w * p[ c + 1 ]; }
		}
	}
	U.see = uniform( 0 ); fern.mat.positionNode = positionLocal.sub( vec3( 0, attribute( 'aSenk', 'float' ).mul( U.see ), 0 ) );
	const grob = ( x, z ) => { const u = M.clamp( ( x - gx ) / GC, 0, GN - 1.01 ), v = M.clamp( ( z - gz ) / GC, 0, GN - 1.01 ), i = Math.floor( u ), j = Math.floor( v ), a = u - i, b = v - j, k = j * GN + i; return ( G[ k ] * ( 1 - a ) + G[ k + 1 ] * a ) * ( 1 - b ) + ( G[ k + GN ] * ( 1 - a ) + G[ k + GN + 1 ] * a ) * b; };
	const boden = ( x, z ) => {
		const { e, s } = wo( x, z ), c = bucht( s );
		if ( e <= 0 ) { const d = - e; return LV - L( 3.6 * ( 1 - Math.exp( - d / 8 ) ), 3.2 * ( 1 - Math.exp( - d / 22 ) ), c ) + 0.09 * noise( x * 0.5, z * 0.5 ) * Math.min( 1, d / 3 ); }
		const nah = L( 0.55 * S( e, 0, 1.7 ) + 0.13 * e, 0.095 * e + 0.45 * S( e, 7, 15 ), c ), g = grob( x, z ) - LV, y = L( nah, Math.max( nah * 0.6, g + 0.6 ), S( e, 14, 46 ) );
		return LV + L( y + ( 0.34 * noise( x * 0.11, z * 0.11 ) + 0.3 * noise( x * 0.27 + 4, z * 0.27 ) * ( 1 - c * 0.6 ) ) * S( e, 3, 12 ) + 0.05 * noise( x * 0.9, z * 0.9 ) * S( e, 0.4, 2 ), g - 3, S( e, 66, 80 ) );
	};

	// --- Steg: gerade hinaus, vorn links eine kleine Plattform. a = Meter vom Ufer weg, b = nach rechts
	const s0 = ort( 0.004, 3.2 ), STEG = { x: s0.x, z: s0.z, y: LV + 0.44, len: 14.2, half: 0.82, pa: 10.6, pb: - 2.6 }, sw = ( a, b, y = 0 ) => V3( STEG.x + F.x * a + T.x * b, STEG.y + y, STEG.z + F.z * a + T.z * b );
	const ab = ( x, z ) => { const dx = x - STEG.x, dz = z - STEG.z; return [ dx * F.x + dz * F.z, dx * T.x + dz * T.z ]; };
	const aufSteg = ( x, z, m = 0 ) => { const [ a, b ] = ab( x, z ); return a > - 0.05 - m && a < STEG.len + m && b < STEG.half + m && b > ( a > STEG.pa - m ? STEG.pb : - STEG.half ) - m; };
	const hoch = ( x, z ) => { if ( aufSteg( x, z ) ) return STEG.y; const y = boden( x, z ); return eisig() && y < LV ? LV + 0.02 : y; };

	// --- Bäume: rings ums Wasser als Bilder, rund um die Bucht wachsen aus der Nähe echte heraus
	const wald = [], blocks = [], zelle = new Map(), zk = ( x, z ) => Math.floor( x / 6 ) + ':' + Math.floor( z / 6 ), umher = ( x, z, f ) => { for ( let i = - 1; i < 2; i ++ ) for ( let j = - 1; j < 2; j ++ ) for ( const t of zelle.get( zk( x + i * 6, z + j * 6 ) ) ?? [] ) f( t ); };
	{
		const want = LOW ? 1200 : LITE ? 1900 : MID ? 2600 : 3400, p = {};
		const setz = ( th, e ) => {
			ort( th, e, p ); const { s } = wo( p.x, p.z ), c = bucht( s ); if ( e < 4.5 + 2.5 * noise( p.x / 14, p.z / 14 ) || c > 0 && e < 17 * c + 2 * noise( p.x / 5, 3 ) || Math.abs( s ) < 2.2 && e < 40 ) return 0;
			if ( noise( p.x / 75 + 2, p.z / 75 ) > 0.26 + e * 0.004 ) return 0; let eng = false; umher( p.x, p.z, t => { if ( Math.hypot( t[ 0 ] - p.x, t[ 2 ] - p.z ) < 3.1 ) eng = true; } ); if ( eng ) return 0;
			const y = boden( p.x, p.z ), leafy = q0() < 0.34 - e * 0.004 ? 1 : 0, t = [ p.x, y - 0.15, p.z, leafy ? q( 7, 12.5 ) : q( 9, 17 ) * ( e < 9 ? 0.8 : 1 ), q0(), leafy, q0() ], k = zk( p.x, p.z ); wald.push( t ); zelle.has( k ) ? zelle.get( k ).push( t ) : zelle.set( k, [ t ] ); if ( Math.abs( s ) < 40 && e < 32 ) blocks.push( [ p.x, p.z, 0.42 ] ); return 1;
		};
		for ( let i = 0, n = 0; i < 900 && n < 170; i ++ ) n += setz( q( - 62, 62 ) / R0, 4 + 46 * q0() );
		for ( let i = 0; i < want * 4 && wald.length < want; i ++ ) setz( q0() * 2 * Math.PI, 4.5 + 68 * Math.pow( q0(), 1.7 ) );
		if ( talwaldBild ) { const SECT = 8, lists = Array.from( { length: SECT * 2 }, () => [] ); for ( const t of wald ) lists[ Math.floor( ( Math.atan2( t[ 0 ] - LAKE.x, t[ 2 ] - LAKE.z ) / ( 2 * Math.PI ) + 1 ) % 1 * SECT ) * 2 + ( t[ 5 ] ? 1 : 0 ) ].push( t ); const mx = sw( 2, 0 ); gipfel.talwald( lists, group, t => Math.hypot( t[ 0 ] - mx.x, t[ 2 ] - mx.z ) < ( LITE ? 34 : MID ? 42 : 50 ) ); }
	}

	// --- Uferband und Wasser
	const strahlen = []; { const fein = LOW ? 1.6 : LITE ? 1.1 : 0.75, weit = LOW ? 13 : LITE ? 9.5 : 7; let s = - 46; for ( ; s < 46; s += Math.abs( s ) < 32 ? fein : fein * 2.4 ) strahlen.push( s / R0 ); for ( let th = s / R0; th < 2 * Math.PI - 46 / R0; th += weit * tab( KT, th ) / tab( RT, th ) ) strahlen.push( th ); strahlen.push( 2 * Math.PI - 46 / R0 ); }
	{
		const E = LOW ? [ - 40, - 18, - 9, - 4.5, - 2, - 0.8, 0, 0.8, 1.8, 3.4, 5.5, 8.5, 13, 20, 30, 44, 60, 80 ] : [ - 40, - 24, - 14, - 8.5, - 5.5, - 3.5, - 2.2, - 1.3, - 0.6, 0, 0.6, 1.2, 2, 3, 4.2, 5.6, 7.4, 9.6, 12.4, 16, 21, 28, 37, 48, 60, 70, 80 ], W = E.length, p = {}, e0 = 0.4, n = V3( 0, 0, 0 );
		const stoffe = new THREE.MeshStandardNodeMaterial( { roughness: 0.95, fog: false } );
		{
			const A = attribute( 'aU', 'vec3' ), e = A.x, strand = A.y, pw = positionWorld, xz = pw.xz, N = normalWorldGeometry, d = pw.sub( cameraPosition ).length(), nahe = smoothstep( 8, 45, d ).oneMinus();
			const n1 = noise2( xz.mul( 0.19 ) ), n2 = noise2( xz.mul( 0.63 ) ), t1 = texture( stein, xz.div( 1.15 ) ), t2 = texture( stein, xz.div( 3.3 ).add( 0.37 ) ), t3 = texture( stein, xz.div( 0.43 ).add( 0.6 ) );
			const korn = t1.b.mul( 0.5 ).add( t2.b.mul( 0.3 ) ).add( mix( float( 0.13 ), t3.b.mul( 0.2 ), nahe ) ), tief = float( LV ).sub( pw.y );
			const kies = mix( vec3( 0.085, 0.078, 0.067 ), vec3( 0.34, 0.318, 0.28 ), smoothstep( 0.3, 0.85, korn ) ).mul( n1.mul( 0.16 ).add( 1 ) );
			const g1 = natur ? lum( texture( natur.boden, xz.div( 1.7 ) ).rgb ).mul( 3.1 ) : korn.add( 0.3 ), g2 = natur ? lum( texture( natur.boden, xz.div( 5.3 ).add( 0.3 ) ).rgb ).mul( 3.4 ) : float( 0.9 ), g = g1.mul( 0.62 ).add( g2.mul( 0.5 ) ).clamp( 0.2, 1.7 );
			const moos = mix( vec3( 0.088, 0.064, 0.036 ), vec3( 0.066, 0.092, 0.024 ), smoothstep( - 0.25, 0.3, n1.add( n2.mul( 0.5 ) ) ) ).mul( g ).mul( A.z ), wiese = mix( vec3( 0.045, 0.062, 0.015 ), vec3( 0.115, 0.135, 0.036 ), g.mul( 0.6 ).add( n2.mul( 0.2 ) ).clamp( 0, 1 ) ).mul( A.z.mul( 0.6 ).add( 0.4 ) );
			const rand = n2.mul( 0.9 ).add( korn.sub( 0.5 ).mul( 2.2 ) ), gras = smoothstep( mix( float( 1.1 ), float( 4.4 ), strand ), mix( float( 2 ), float( 5.8 ), strand ), e.add( rand ) ), inWald = smoothstep( mix( float( 5 ), float( 15 ), strand ), mix( float( 9 ), float( 21 ), strand ), e.add( rand.mul( 2 ) ) );
			let c = mix( kies, mix( wiese, wiese.mul( vec3( 1.9, 1.15, 0.7 ) ), U.autumn.mul( 0.7 ) ), gras ); c = mix( c, mix( moos, moos.mul( vec3( 1.5, 1, 0.65 ) ), U.autumn.mul( 0.6 ) ), inWald );
			const nass = smoothstep( 0.02, 0.13, tief.negate().add( n2.mul( 0.03 ) ) ).oneMinus(); c = c.mul( nass.mul( 0.45 ).oneMinus() );
			const w1 = natur ? texture( natur.wave, xz.mul( 0.21 ).add( vec2( time.mul( 0.022 ), time.mul( 0.016 ) ) ) ).z : float( 0.5 ), w2 = natur ? texture( natur.wave, xz.mul( 0.24 ).sub( vec2( time.mul( 0.019 ), time.mul( - 0.013 ) ) ).add( 0.31 ) ).z : float( 0.2 );
			const netz = pow( w1.sub( w2 ).abs().mul( 5 ).oneMinus().max( 0 ), 5 ).mul( smoothstep( 0.03, 0.25, tief ) ).mul( U.winter.oneMinus() ).mul( nahe ); // Lichtnetz der Wellen am Grund
			c = mix( c, c.mul( exp( tief.max( 0 ).mul( vec3( - 0.95, - 0.34, - 0.3 ) ) ) ).mul( netz.mul( 1.3 ).add( 0.95 ) ), step( 0, tief ) );
			stoffe.colorNode = c; wetted( stoffe, 0.4, 0.4 );
			const weiss = smoothstep( 0.5, 0.72, N.y.add( korn.mul( 0.2 ) ) ).mul( smoothstep( - 0.02, 0.05, tief.negate() ) ).mul( U.winter ); stoffe.colorNode = mix( stoffe.colorNode, SNOW.mul( n2.mul( 0.05 ).add( korn.mul( 0.08 ) ).add( 0.96 ) ), weiss );
			stoffe.roughnessNode = mix( float( 0.95 ), float( 0.5 ), nass.mul( weiss.oneMinus() ) );
			const bu = t1.xy.add( t2.xy ).sub( 1 ).mul( gras.mul( 0.6 ).oneMinus() ); stoffe.normalNode = normalize( N.add( vec3( bu.x, 0, bu.y ).mul( 1.5 ).mul( weiss.mul( 0.8 ).oneMinus() ).mul( nahe ) ) ).transformDirection( cameraViewMatrix );
			stoffe.outputNode = vec4( air( output.rgb, false ), 1 );
		}
		const CH = LOW ? 60 : 72, hoehe = ( x, z ) => boden( x, z );
		for ( let c = 0; c < strahlen.length - 1; c += CH ) {
			const end = Math.min( strahlen.length - 1, c + CH ), P3 = [], Ns = [], A = [], I = [];
			for ( let i = c; i <= end; i ++ ) for ( let j = 0; j < W; j ++ ) {
				ort( strahlen[ i ], E[ j ], p ); const { x, z } = p, y = hoehe( x, z ), d = Math.max( e0, Math.abs( E[ j ] ) * 0.05 ), { e, s } = wo( x, z ); let dunkel = 1; if ( e > 2 ) umher( x, z, t => { const r = Math.hypot( t[ 0 ] - x, t[ 2 ] - z ) / ( t[ 3 ] * 0.3 ); if ( r < 1 ) dunkel *= 1 - 0.5 * ( 1 - r * r ); } );
				n.set( hoehe( x - d, z ) - hoehe( x + d, z ), 2 * d, hoehe( x, z - d ) - hoehe( x, z + d ) ).normalize(); P3.push( x, y, z ); Ns.push( n.x, n.y, n.z ); A.push( e, bucht( s ), Math.max( 0.3, dunkel ) );
				if ( i < end && j < W - 1 ) { const k = ( i - c ) * W + j; I.push( k, k + 1, k + W, k + 1, k + W + 1, k + W ); }
			}
			const g = new THREE.BufferGeometry(); g.setAttribute( 'position', new THREE.Float32BufferAttribute( P3, 3 ) ); g.setAttribute( 'normal', new THREE.Float32BufferAttribute( Ns, 3 ) ); g.setAttribute( 'aU', new THREE.Float32BufferAttribute( A, 3 ) ); g.setIndex( I );
			if ( c === 0 ) { const a = V3( P3[ 0 ], 0, P3[ 2 ] ), b = V3( P3[ 3 ], 0, P3[ 5 ] ).sub( a ), d = V3( P3[ W * 3 ], 0, P3[ W * 3 + 2 ] ).sub( a ); bergsee0.flip = b.cross( d ).y < 0; } if ( bergsee0.flip ) { for ( let k = 0; k < I.length; k += 3 ) { const t = I[ k ]; I[ k ] = I[ k + 1 ]; I[ k + 1 ] = t; } g.setIndex( I ); }
			const m = new THREE.Mesh( g, stoffe ); m.receiveShadow = true; m.renderOrder = 5; group.add( m );
		}
	}
	// Kringel auf dem Wasser: x, z, Alter, Stärke
	const KN = LITE ? 4 : 6, kringel = Array.from( { length: KN }, () => new THREE.Vector4( 0, 0, 99, 0 ) ), ringe = uniformArray( kringel, 'vec4' ); let kn = 0;
	const kreis = ( x, z, k = 1 ) => { if ( eisig() ) return; kringel[ kn = ( kn + 1 ) % KN ].set( x, z, 0, k ); };
	const wasser = ( () => {
		const ER = [ - 40, - 20, - 11, - 6, - 3.2, - 1.5, - 0.6, 0, 0.9 ], MR = [ 0, 0.35, 0.66, 0.86 ], W = ER.length + MR.length, P3 = [], A = [], I = [], p = {};
		strahlen.forEach( ( th, i ) => { const R = tab( RT, th ); for ( let j = 0; j < W; j ++ ) { ort( th, j < MR.length ? - ( R * ( 1 - MR[ j ] ) - 40 * MR[ j ] ) * tab( KT, th ) + 0 : ER[ j - MR.length ], p ); if ( j < MR.length ) { const r = ( R - 40 ) * MR[ j ]; p.x = LAKE.x + ( O.x * Math.cos( th ) + T.x * Math.sin( th ) ) * r; p.z = LAKE.z + ( O.z * Math.cos( th ) + T.z * Math.sin( th ) ) * r; } P3.push( p.x, LV, p.z ); A.push( j < MR.length ? 4 : LV - boden( p.x, p.z ) ); if ( i < strahlen.length - 1 && j < W - 1 ) { const k = i * W + j; I.push( k, k + 1, k + W, k + 1, k + W + 1, k + W ); } } } );
		if ( bergsee0.flip ) for ( let k = 0; k < I.length; k += 3 ) { const t = I[ k ]; I[ k ] = I[ k + 1 ]; I[ k + 1 ] = t; }
		const g = new THREE.BufferGeometry(); g.setAttribute( 'position', new THREE.Float32BufferAttribute( P3, 3 ) ); g.setAttribute( 'aT', new THREE.Float32BufferAttribute( A, 1 ) ); g.setIndex( I );
		const mat = new THREE.MeshBasicNodeMaterial( { transparent: true, depthWrite: false, fog: false } ), tief = attribute( 'aT', 'float' ), pw = positionWorld, xz = pw.xz, to = pw.sub( cameraPosition ), d = to.length(), V = to.div( d ), welle = ( k, x, y ) => natur ? texture( natur.wave, xz.mul( k ).add( vec2( x, y ).mul( time ) ) ).xy.sub( 0.5 ) : vec2( noise2( xz.mul( k * 5 ).add( time.mul( x * 5 ) ) ), noise2( xz.mul( k * 5 ).add( 7 ).add( time.mul( y * 5 ) ) ) ).mul( 0.4 );
		const boe = noise2( xz.mul( 0.011 ).add( vec2( time.mul( 0.018 ), time.mul( 0.01 ) ) ) ).mul( 0.5 ).add( 0.5 ), regen = U.rain; // Windfelder: stellenweise spiegelglatt, stellenweise gekräuselt
		let N2 = welle( 0.031, 0.006, 0.004 ).mul( 0.5 ).add( welle( 0.12, - 0.016, 0.02 ).mul( smoothstep( 30, 260, d ).oneMinus() ) ); if ( ! LOW ) N2 = N2.add( welle( 0.53, 0.05, - 0.04 ).mul( 0.9 ).mul( smoothstep( 8, 70, d ).oneMinus() ) );
		N2 = N2.mul( boe.mul( boe ).mul( 0.34 ).add( 0.07 ).add( regen.mul( 0.25 ) ) ).mul( smoothstep( 60, 900, d ).mul( 0.5 ).oneMinus() );
		let rn = vec2( 0 ), rk = float( 0 ); for ( let i = 0; i < KN; i ++ ) { const r = ringe.element( i ), v = xz.sub( r.xy ), l = v.length().max( 0.01 ), x = l.sub( r.z.mul( 0.62 ) ), a = exp( x.mul( x ).mul( - 11 ) ).mul( r.w ).mul( exp( r.z.mul( - 0.85 ) ) ).mul( smoothstep( 0, 0.15, r.z ) ); rn = rn.add( v.div( l ).mul( sin( x.mul( 19 ) ) ).mul( a ) ); rk = rk.add( a ); }
		const N = normalize( vec3( N2.x.add( rn.x.mul( 0.34 ) ), 1, N2.y.add( rn.y.mul( 0.34 ) ) ) ), dn = V.dot( N ).min( - 0.02 ), Rr = V.sub( N.mul( dn.mul( 2 ) ) ), R = normalize( vec3( Rr.x, Rr.y.max( 0.004 ), Rr.z ) );
		const himm = mix( min( himmel.at( R ), vec3( 0.95 ) ), mix( U.skyLow, U.skyUp, smoothstep( 0.02, 0.5, R.y ) ), max( U.night, U.gloom ) );
		const el = atan( R.y, R.xz.length() ).div( Math.PI / 4 ).clamp( 0.001, 0.999 ), bi = texture( seeBild, vec2( atan( R.x, R.z ).div( Math.PI * 2 ), pow( el, 1 / 1.5 ) ) ).level( LOW ? 0 : 0.4 );
		const bN = normalize( vec3( bi.r.mul( 2 ).sub( 1 ), 0.55, bi.b.mul( 2 ).sub( 1 ) ) ), ton = bi.g.mul( bi.g ), stoffB = mix( mix( vec3( 0.03, 0.05, 0.02 ), vec3( 0.17, 0.165, 0.15 ), smoothstep( 0.05, 0.16, ton ) ), vec3( 0.72, 0.76, 0.82 ), smoothstep( 0.3, 0.55, ton ) ), bergL = mix( stoffB, vec3( 0.5, 0.55, 0.62 ), U.winter.mul( 0.7 ) ).mul( U.farSun.div( 1.6 ).mul( max( dot( bN, U.sunDir ), 0 ) ).add( U.farSky.div( 1.25 ).mul( 0.8 ) ) );
		const dunstB = mix( bergL, U.fogColor.mul( U.farAir ), smoothstep( 0.55, 0, el ).mul( 0.16 ).add( 0.1 ).add( U.gloom.mul( 0.5 ) ).add( U.meer.mul( 0.5 ) ).min( 1 ) ), bild = mix( himm, dunstB, smoothstep( 0.25, 0.75, bi.a ) );
		const fr = pow( dn.add( 1 ).clamp( 0, 1 ), 5 ).mul( 0.94 ).add( 0.035 ), sonne = pow( max( dot( R, U.sunDir ), 0 ), 420 ).mul( 9 ).add( pow( max( dot( R, U.sunDir ), 0 ), 60 ).mul( 0.25 ) ).mul( U.gloom.mul( 0.9 ).oneMinus() );
		const grund = mix( vec3( 0.028, 0.105, 0.098 ), vec3( 0.007, 0.046, 0.056 ), smoothstep( 0.4, 3.2, tief ) ).mul( U.farSky.mul( 1.5 ).add( U.farSun.mul( 0.5 ).mul( max( U.sunDir.y, 0 ) ) ) ), deck = exp( tief.max( 0 ).mul( - 0.95 ) ).oneMinus();
		const aW = fr.add( fr.oneMinus().mul( deck ) ).clamp( 0.001, 1 ), cW = grund.mul( fr.oneMinus() ).mul( deck ).add( bild.add( U.sunColor.mul( sonne ) ).mul( fr ) ).div( aW );
		const eN = noise2( xz.mul( 0.06 ) ).add( noise2( xz.mul( 0.31 ) ).mul( 0.5 ) ), risse = natur ? texture( natur.wave, xz.mul( 0.023 ) ).z.sub( texture( natur.wave, xz.mul( 0.029 ).add( 0.4 ) ).z ).abs().mul( 16 ).oneMinus().max( 0 ) : float( 0 ), schnee = smoothstep( - 0.12, 0.16, eN );
		const eis = mix( mix( vec3( 0.12, 0.2, 0.23 ), vec3( 0.45, 0.52, 0.56 ), risse.mul( 0.7 ) ), vec3( 0.66, 0.71, 0.78 ), schnee ).mul( U.farSky.mul( 1.05 ).add( U.farSun.mul( 0.62 ).mul( max( U.sunDir.y, 0 ).mul( 0.8 ).add( 0.1 ) ) ) ).add( bild.mul( fr ).mul( schnee.mul( 0.9 ).oneMinus() ).mul( 0.6 ) ); // gefroren: blankes dunkles Eis mit Sprüngen, dazwischen Schnee
		mat.colorNode = air( mix( cW, eis, U.winter ), false ); mat.opacityNode = mix( aW.mul( smoothstep( 0, 0.045, tief.add( N2.x.mul( 0.12 ) ).add( sin( time.mul( 0.9 ).add( xz.x.mul( 0.4 ) ) ).mul( 0.008 ) ) ) ), smoothstep( - 0.02, 0.01, tief ), U.winter );
		const m = new THREE.Mesh( g, mat ); m.renderOrder = 7; m.userData.immerNeu = true; m.frustumCulled = false; group.add( m ); return m;
	} )();
