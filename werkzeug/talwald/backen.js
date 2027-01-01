// Nimmt die Bäume der Lichtung aus sechs Höhenwinkeln und acht Richtungen auf (Talwald am Gipfel und an der Seilrutsche).
// Diese Zeilen in einer Kopie von index.html direkt vor „// von der Lichtung aus nah -> fern" einsetzen, mit ?hoch&webgl laden und
// window.__backen( async ( name, bytes ) => … ) aufrufen; die Rohbilder macht packen.py zu natur/talwald_rund.webp.
// R, G = Richtung der Oberfläche in der Bildebene, B = Helligkeit (unter 0.22 Holz, darüber Laub), A = Maske
window.__backen = async save => {
	const N = 384, AZ = 8, rt = new THREE.RenderTarget( N, N, { samples: 4, type: THREE.UnsignedByteType } ), box = {};
	const cam = new THREE.OrthographicCamera( - 1, 1, 1, - 1, 0.1, 80 ), ROWS = [ 0, 18, 36, 54, 72, 90 ];
	const inCard = () => { const n = cameraViewMatrix.transformDirection( normalWorldGeometry ); return n.xy.mul( 0.5 ).add( 0.5 ); };
	const leaf = ( tex, fir ) => {
		const m = new THREE.MeshBasicNodeMaterial( { side: THREE.DoubleSide, fog: false } ), px = texture( tex, uv() ).bias( - 0.5 ), t = lum( px.rgb ).mul( 4 );
		const tone = t.mul( smoothstep( 0.45, 1, px.a ).mul( 0.5 ).add( 0.68 ) ).mul( attribute( 'aShade', 'float' ) ).clamp( 0, 1 );
		m.outputNode = vec4( inCard(), sqrt( tone ).mul( 0.72 ).add( 0.28 ), 1 ); m.opacityNode = px.a; m.alphaTest = 0.45; return m;
	};
	const wood = birch => { const m = new THREE.MeshBasicNodeMaterial( { fog: false } ), p = positionWorld, k = birch ? smoothstep( 0.28, 0.42, noise3( vec3( p.x.mul( 5 ), p.y.mul( 11 ), p.z.mul( 5 ) ) ) ).oneMinus().mul( 0.15 ).add( 0.03 ) : float( 0.09 ); m.outputNode = vec4( inCard(), k, 1 ); return m; };
	const F = leaf( natur.tanne, true ), L = leaf( natur.laub, false ), W = wood( false ), B = wood( true );
	let col = 0;
	for ( const [ key, f, w, H ] of [ [ 'fichte0nah', F, W, CONIFER_H ], [ 'fichte1nah', F, W, CONIFER_H ], [ 'laub0nah', L, W, LEAF_H ], [ 'laub1nah', L, W, LEAF_H ], [ 'birke0nah', L, B, LEAF_H ], [ 'birke1nah', L, B, LEAF_H ] ] ) {
		const [ crown, trunk ] = tpl[ key ], s = new THREE.Scene(), g = new THREE.Group(); g.add( new THREE.Mesh( crown, f ), new THREE.Mesh( trunk, w ) ); g.children.forEach( m => m.frustumCulled = false ); s.add( g );
		crown.computeBoundingBox(); const b = crown.boundingBox; box[ key ] = [ b.min.x, b.max.x, b.min.y, b.max.y, b.min.z, b.max.z ].map( v => + v.toFixed( 2 ) );
		const R = H * 0.56, mid = H * 0.53; cam.left = - R; cam.right = R; cam.top = R; cam.bottom = - R; cam.updateProjectionMatrix();
		for ( let a = 0; a < AZ; a ++ ) for ( let r = 0; r < ROWS.length; r ++ ) {
			g.rotation.y = a / AZ * Math.PI * 2;
			const e = Math.min( ROWS[ r ], 89.9 ) * Math.PI / 180; cam.position.set( 0, mid + Math.sin( e ) * 40, Math.cos( e ) * 40 ); cam.lookAt( 0, mid, 0 ); cam.updateMatrixWorld();
			const old = renderer.getRenderTarget(), cc = new THREE.Color(), ca = renderer.getClearAlpha(); renderer.getClearColor( cc );
			renderer.setClearColor( 0x000000, 0 ); renderer.setRenderTarget( rt ); renderer.clear(); renderer.render( s, cam ); renderer.setRenderTarget( old ); renderer.setClearColor( cc, ca );
			await save( `roh_${ col }_${ r }_${ a }`, await renderer.readRenderTargetPixelsAsync( rt, 0, 0, N, N ) );
		}
		col ++;
	}
	return box;
};

