# Macht aus den Rohbildern von backen.js natur/talwald_rund.webp (je Zeile zwei Streifen zu acht Richtungen; Streifen = Baum * 6 + Höhenwinkel)
import sys, os
import numpy as np
from PIL import Image, ImageFilter
D = sys.argv[ 1 ]; Z = os.path.join( os.path.dirname( os.path.abspath( __file__ ) ), '..', '..', 'natur' )
N = 384
def cell( c, r, d ):
    a = np.frombuffer( open( f'{D}/roh_{c}_{r}_{d}.raw', 'rb' ).read(), np.uint8 ).reshape( N, N, 4 ).astype( np.float32 ) / 255
    rgb, al = a[ ..., :3 ], a[ ..., 3: ]                       # Kanten sind schon mit der Maske verrechnet
    down = lambda x, k: x.reshape( x.shape[ 0 ] // k, k, x.shape[ 1 ] // k, k, -1 ).mean( ( 1, 3 ) )
    p, m = down( rgb, 2 ), down( al, 2 )
    out = p / np.maximum( m, 1e-4 ); known = m > 0.02; k, q, w = 2, p, m
    fill = np.zeros_like( p ); have = np.zeros( m.shape, bool )
    while q.shape[ 0 ] > 3:                                    # leere Stellen aus immer gröberen Stufen füllen, sonst dunkle Säume
        q, w = down( q, 2 ), down( w, 2 ); up = lambda x: np.repeat( np.repeat( x, k, 0 ), k, 1 )
        v, h = up( q / np.maximum( w, 1e-5 ) ), up( w > 0.004 ); use = h & ~have; fill = np.where( use, v, fill ); have |= use; k *= 2
    return np.concatenate( [ np.where( known, out, fill ), m ], -1 )
streif = lambda s: np.concatenate( [ cell( s // 6, s % 6, d ) for d in range( 8 ) ], 1 )
img = np.concatenate( [ np.concatenate( [ streif( 2 * z ), streif( 2 * z + 1 ) ], 1 ) for z in range( 18 ) ], 0 )
soft = Image.fromarray( ( np.clip( img, 0, 1 ) * 255 + 0.5 ).astype( np.uint8 ), 'RGBA' )
r, g, b, a = soft.split(); b = b.filter( ImageFilter.UnsharpMask( 1.6, 90, 0 ) ) # Blätter und Zweige etwas klarer
im = Image.merge( 'RGBA', ( r, g, b, a ) )
im.save( f'{Z}/talwald_rund.webp', quality=88, alpha_quality=80, method=6, exact=True )
klein = Image.merge( 'RGBA', [ x.resize( ( 2048, 2304 ), Image.BOX ) for x in im.split() ] ) # je Kanal: sonst werden leere Stellen schwarz und die Kanten dunkel
klein.save( f'{Z}/talwald_rund_klein.webp', quality=88, alpha_quality=80, method=6, exact=True )
px = np.array( im ); show = np.where( px[ ..., 3: ] > 110, np.repeat( px[ ..., 2:3 ], 3, 2 ), 200 ).astype( np.uint8 )[ ::-1 ]
Image.fromarray( show ).save( f'{D}/atlas.jpg' ); print( os.path.getsize( f'{Z}/talwald_rund.webp' ) )
