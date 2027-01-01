# Bergpanorama rund um die Seebucht für die Spiegelung im Wasser: ein Strahl je Bildpunkt gegen das fertige Gelände (natur/gipfel.bin).
#   Rot, Blau = Neigung, Grün = Helligkeit des Bodens (dunkel = Wald, hell = Schnee), Alpha = hier steht Land vor dem Himmel. Höhe 0 bis 45 Grad.
#   Aufruf im Projektordner: python werkzeug/see/spiegel.py
import numpy as np
from PIL import Image
C = ( -207.1, 149.5, 199.6 ); LEVEL = -112.; W, K = 1024, 128; D0, D1 = 6., 3900.; LOGD = np.log( D1 / D0 )
parts = [ ( 576, 43 * ( 600 / 43 ) ** ( np.arange( 75 ) / 74 ) ), ( 1152, 600 * 6.5 ** ( np.arange( 65 ) / 64 ) ) ]
buf = open( 'natur/gipfel.bin', 'rb' ).read(); cnt = sum( n * len( r ) for n, r in parts ); H = np.frombuffer( buf, np.int16, cnt ) / 40.
H1 = H[ : 576 * 75 ].reshape( 75, 576 ); H2 = H[ 576 * 75 : ].reshape( 65, 1152 )
def hoehe( x, z ):
    u, v = x - C[ 0 ], z - C[ 2 ]; d = np.hypot( u, v ); t = np.mod( np.arctan2( u, v ) / ( 2 * np.pi ), 1 )
    def g( A, n, j ):
        a = t * n; i = np.floor( a ).astype( int ); f = a - i; j0 = np.clip( np.floor( j ).astype( int ), 0, A.shape[ 0 ] - 2 ); e = np.clip( j - j0, 0, 1 ); p, q = i % n, ( i + 1 ) % n
        return ( A[ j0, p ] * ( 1 - f ) + A[ j0, q ] * f ) * ( 1 - e ) + ( A[ j0 + 1, p ] * ( 1 - f ) + A[ j0 + 1, q ] * f ) * e
    l = np.log( np.maximum( d, 43 ) )
    return np.where( d < 600, g( H1, 576, ( l - np.log( 43 ) ) / np.log( 600 / 43 ) * 74 ), g( H2, 1152, ( l - np.log( 600 ) ) / np.log( 6.5 ) * 64 ) ), d, t
col = np.asarray( Image.open( 'natur/gipfel.webp' ).convert( 'RGB' ) ) / 255.; nor = np.asarray( Image.open( 'natur/gipfel_n.webp' ).convert( 'RGB' ) )
a0 = 960.; ex, ez = C[ 0 ] + np.sin( 2.3 ) * a0, C[ 2 ] + np.cos( 2.3 ) * a0 # Blickpunkt: 90 m vor dem Steg
az = ( np.arange( W ) + 0.5 ) / W * 2 * np.pi; out = np.zeros( ( K, W, 4 ), np.uint8 ); out[ ..., :3 ] = ( 128, 60, 128 )
el = ( ( np.arange( K ) + 0.5 ) / K ) ** 1.5 * np.pi / 4; tn = np.tan( el ) # unten feiner
horizont = np.full( W, -1. )
s = 90.
while s < 5200:
    x, z = ex + np.sin( az ) * s, ez + np.cos( az ) * s; y, d, t = hoehe( x, z ); ok = ( d < 3880 ) & ( y > LEVEL + 0.5 )
    v = np.clip( ( np.log( np.maximum( d, D0 ) / D0 ) / LOGD ) ** 2.2, 0, 1 ); px = ( t * col.shape[ 1 ] ).astype( int ) % col.shape[ 1 ]; py = np.clip( ( v * col.shape[ 0 ] ).astype( int ), 0, col.shape[ 0 ] - 1 )
    c = col[ py, px ] ** 2.2; n = nor[ py, px ]; lum = c @ np.array( [ 0.2126, 0.7152, 0.0722 ] ); wald = ( lum < 0.09 ) & ( y < 60 )
    top = ( y + np.where( wald, 11, 0 ) - LEVEL - 1 ) / s
    neu = ok & ( top > horizont )
    for i in np.nonzero( neu )[ 0 ]:
        m = ( tn > horizont[ i ] ) & ( tn <= top[ i ] ); out[ m, i, 0 ] = n[ i, 0 ]; out[ m, i, 2 ] = n[ i, 2 ]; out[ m, i, 1 ] = np.sqrt( min( 1, lum[ i ] ) ) * 255; out[ m, i, 3 ] = 255; horizont[ i ] = top[ i ]
    s += max( 4, s * 0.006 )
print( 'hoechster Gipfel', np.degrees( np.arctan( horizont.max() ) ).round( 1 ), 'Grad bei Azimut', np.degrees( az[ horizont.argmax() ] ).round( 1 ), '; Mittel', np.degrees( np.arctan( horizont ) ).mean().round( 1 ) )
# Farben über den Rand hinausziehen, damit an der Kante nichts Dunkles durchschlägt
for i in range( W ):
    k = np.nonzero( out[ :, i, 3 ] )[ 0 ]
    if len( k ): out[ k[ -1 ] + 1 :, i, :3 ] = out[ k[ -1 ], i, :3 ]
Image.fromarray( out, 'RGBA' ).save( 'natur/see_berge.webp', quality=86, method=6, exact=True )
