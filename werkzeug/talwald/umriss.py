# Rechnet zu jeder Aufnahme in natur/talwald_rund.webp einen knappen Umriss aus sechs Ecken (für UMRISS in index.html):
# y unten, Mitte, oben und dort jeweils die halbe Breite. Jeder Eintrag deckt auch den nächsten Höhenwinkel mit ab.
import os, numpy as np
from PIL import Image
a = np.array( Image.open( os.path.join( os.path.dirname( os.path.abspath( __file__ ) ), '..', '..', 'natur', 'talwald_rund.webp' ) ) )[ ..., 3 ]; n = a.shape[ 0 ] // 18
g = ( np.arange( n ) + 0.5 ) / n; pos = ( g - 0.5 ) / 0.496; out = []; fill = []
for r in range( 6 ):
    for c in range( 6 ):
        m = np.zeros( ( n, n ), bool )
        for q in ( r, min( r + 1, 5 ) ): 
            for d in range( 8 ): s = c * 6 + q; z = s // 2; x = s % 2 * 8 + d; m |= a[ z * n:( z + 1 ) * n, x * n:( x + 1 ) * n ] > 40
        ys = np.where( m.any( 1 ) )[ 0 ]; Y = pos[ ys ]; W = np.array( [ np.abs( pos[ m[ y ] ] ).max() for y in ys ] ) + 0.015; y0, y1 = Y[ 0 ] - 0.015, Y[ -1 ] + 0.015; best = None
        for ym in np.linspace( y0, y1, 13 )[ 1:-1 ]:
            lo, hi = Y <= ym, Y > ym; s = ( Y[ lo ] - y0 ) / ( ym - y0 ); t = ( Y[ hi ] - ym ) / ( y1 - ym )
            for k in np.linspace( 0.1, 1, 46 ):
                if ( W[ lo ][ s > 0.97 ] > k ).any() or ( W[ hi ][ t < 0.03 ] > k ).any(): continue
                b = max( 0.03, ( ( W[ lo ] - k * s ) / np.maximum( 1 - s, 0.03 ) ).max() ); o = max( 0.03, ( ( W[ hi ] - k * ( 1 - t ) ) / np.maximum( t, 0.03 ) ).max() )
                F = ( b + k ) * ( ym - y0 ) + ( k + o ) * ( y1 - ym )
                if best is None or F < best[ 0 ]: best = ( F, y0, ym, y1, b, k, o )
        out += [ round( float( v ), 2 ) for v in best[ 1: ] ]; fill.append( best[ 0 ] / ( 4 * ( 0.6 if c < 2 else 0.78 if c < 4 else 0.5 ) ) )
print( '[ ' + ', '.join( '%g' % v for v in out ).replace( '0.', '.' ) + ' ]' )
import sys; print( 'Fläche gegenüber Rechteck', round( float( np.mean( fill ) ), 2 ), np.round( fill, 2 ).tolist(), file=sys.stderr )
