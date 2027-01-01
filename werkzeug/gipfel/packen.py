# Macht aus den Rohdaten von backen.mjs die Bilder in natur/
import sys, os
from PIL import Image
D = sys.argv[ 1 ]; Z = os.path.join( os.path.dirname( os.path.abspath( __file__ ) ), '..', '..', 'natur' )
for name, size, q in ( ( 'sterne', ( 2048, 256 ), 96 ), ( 'berge', ( 2048, 320 ), 90 ), ( 'berge_n', ( 2048, 320 ), 92 ), ( 'gipfel', ( 4096, 1600 ), 84 ), ( 'gipfel_n', ( 4096, 1600 ), 88 ), ( 'gipfel_fels', ( 512, 512 ), 92 ) ):
    im = Image.frombytes( 'RGBA', size, open( f'{D}/{name}.raw', 'rb' ).read() ).convert( 'RGB' )
    opt = dict( quality=q, method=6 ) if not name.endswith( ( '_n', 'fels' ) ) else dict( quality=q, method=6, use_sharp_yuv=True )
    im.save( f'{Z}/{name}.webp', **opt )
    if size[ 0 ] > 512: im.resize( ( size[ 0 ] // 2, size[ 1 ] // 2 ), Image.LANCZOS ).save( f'{Z}/{name}_klein.webp', **opt )
