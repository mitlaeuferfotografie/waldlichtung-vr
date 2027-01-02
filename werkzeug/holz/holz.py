# Holzbild für die Waldlichtung: natur/holz.jpg, nahtlos kachelnd. Waagrecht = entlang der Faser ( 1,8 m ), senkrecht = quer ( 0,6 m )
#   R = Ton ( Jahresringe, Fasern ), G = Höhe ( für das Relief ), B = Risse und Äste
import numpy as np, sys
from PIL import Image
W = H = 1024; r = np.random.default_rng( 7 )
fx = np.fft.fftfreq( W )[ None, : ]; fy = np.fft.fftfreq( H )[ :, None ]
def rausch( sx, sy ): # weiches Rauschen mit Korrelationslänge in Pixeln, an den Rändern nahtlos
    g = np.exp( - 2 * np.pi ** 2 * ( ( fx * sx ) ** 2 + ( fy * sy ) ** 2 ) ); n = np.real( np.fft.ifft2( np.fft.fft2( r.standard_normal( ( H, W ) ) ) * g ) ); return n / n.std()
st = lambda a, b, x: ( lambda t: t * t * ( 3 - 2 * t ) )( np.clip( ( x - a ) / ( b - a ), 0, 1 ) )
X, Y = np.meshgrid( np.arange( W ), np.arange( H ) )
phase = Y / H * 26 + 1.9 * rausch( 260, 70 ) + 0.5 * rausch( 110, 22 ) + 0.07 * rausch( 40, 4 )
ast = np.zeros( ( H, W ) ); rand = np.zeros( ( H, W ) ); astring = np.zeros( ( H, W ) )
for kx, ky, kr in [ ( 150, 190, 17 ), ( 430, 660, 24 ), ( 700, 330, 13 ), ( 905, 860, 20 ), ( 610, 935, 9 ), ( 300, 440, 8 ) ]:
    dx = ( X - kx + W / 2 ) % W - W / 2; dy = ( Y - ky + H / 2 ) % H - H / 2; d = np.sqrt( ( dx * 1.2 ) ** 2 + dy ** 2 * 0.55 ) * ( 1 + 0.05 * rausch( 14, 14 ) ) / kr
    phase += - np.sign( dy ) * 1.0 * kr / 15 * np.exp( - ( ( dx / ( kr * 3.3 ) ) ** 2 + ( dy / ( kr * 3.6 ) ) ** 2 ) ) * st( 0, 1, np.abs( dy ) / kr ) # Fasern weichen dem Ast aus
    k = 1 - st( 0.85, 1.1, d ); ast = np.maximum( ast, k ); rand = np.maximum( rand, np.exp( - ( ( d - 1 ) / 0.13 ) ** 2 ) ); astring += k * ( 0.5 + 0.5 * np.sin( d * 15 ) )
s = phase % 1; spaet = st( 0.35, 0.9, s ) * ( 1 - st( 0.94, 1, s ) ); spaet *= 0.7 + 0.3 * np.clip( rausch( 200, 9 ), - 1, 1 )
faser = rausch( 70, 0.75 ); fein = rausch( 16, 0.55 ); flecken = rausch( 120, 50 )
riss = st( 2.0, 2.7, rausch( 62, 1.25 ) + 0.5 * spaet ); riss = np.maximum( riss, 0.8 * st( 2.5, 3.0, rausch( 24, 0.8 ) ) ) * ( 1 - ast )
ton = 0.62 - 0.3 * spaet + 0.075 * faser + 0.045 * fein + 0.05 * flecken
ton = ton * ( 1 - ast ) + ast * ( 0.3 + 0.16 * astring + 0.03 * fein ); ton -= 0.2 * rand + 0.3 * riss
hoehe = 0.5 + 0.2 * spaet + 0.06 * faser + 0.04 * fein - 0.5 * riss + 0.16 * ast * ( 0.5 + astring * 0.5 ) - 0.2 * rand
dunkel = np.clip( riss + 0.45 * rand + 0.3 * ast, 0, 1 )
bild = ( np.clip( np.stack( [ ton, hoehe, dunkel ], - 1 ), 0, 1 ) * 255 ).astype( np.uint8 )
Image.fromarray( bild ).save( sys.argv[ 1 ], quality = 86, subsampling = 0, optimize = True )
if len( sys.argv ) > 2: # Ansicht
    t = np.clip( ton, 0, 1 )[ ..., None ]; c = ( np.array( [ .30, .2, .12 ] ) * ( 1 - t ) + np.array( [ .82, .68, .5 ] ) * t ) * ( 1 - 0.6 * dunkel[ ..., None ] ); Image.fromarray( ( np.clip( c, 0, 1 ) * 255 ).astype( np.uint8 ) ).resize( ( 1536, 512 ) ).save( sys.argv[ 2 ] )
