"""Generate Chrome install icons from a versioned 180px golden-walnut PNG.
Uses only Python's standard library; verifies source chunk CRC and pixel stream.
"""
from pathlib import Path
import binascii, struct, zlib
ROOT=Path(__file__).resolve().parent.parent
SOURCE=ROOT/'walnut-tilted-180-v21.png'
SIG=b'\x89PNG\r\n\x1a\n'

def chunks(blob):
    if not blob.startswith(SIG): raise ValueError('Invalid PNG signature')
    off=8
    while off<len(blob):
        n=struct.unpack_from('>I',blob,off)[0]
        kind=blob[off+4:off+8]; end=off+8+n
        if end+4>len(blob): raise ValueError('Truncated PNG chunk')
        payload=blob[off+8:end]
        if binascii.crc32(kind+payload)!=struct.unpack_from('>I',blob,end)[0]:
            raise ValueError('Bad PNG CRC')
        yield kind,payload
        off=end+4
        if kind==b'IEND':
            if off!=len(blob): raise ValueError('Trailing PNG data')
            return
    raise ValueError('Missing PNG end')

def source_pixels():
    width=height=depth=None
    palette=None; data=[]
    for kind,payload in chunks(SOURCE.read_bytes()):
        if kind==b'IHDR':
            width,height,depth,ctype,c,f,i=struct.unpack('>IIBBBBB',payload)
            if (width,height)!=(180,180) or ctype!=3 or depth not in (4,8) or (c,f,i)!=(0,0,0):
                raise ValueError('Unexpected PNG format')
        elif kind==b'PLTE':
            palette=[tuple(payload[i:i+3]) for i in range(0,len(payload),3)]
        elif kind==b'IDAT':
            data.append(payload)
    if not palette or not data: raise ValueError('Missing palette/pixels')
    stride=(width*depth+7)//8
    raw=zlib.decompress(b''.join(data))
    if len(raw)!=height*(stride+1): raise ValueError('Invalid PNG pixel length')
    previous=bytearray(stride); out=[]
    for y in range(height):
        pos=y*(stride+1); f=raw[pos]; row=bytearray(raw[pos+1:pos+1+stride])
        for x in range(stride):
            left=row[x-1] if x else 0
            above=previous[x]; upper_left=previous[x-1] if x else 0
            if f==0: predictor=0
            elif f==1: predictor=left
            elif f==2: predictor=above
            elif f==3: predictor=(left+above)//2
            elif f==4:
                p=left+above-upper_left
                distances=(abs(p-left),abs(p-above),abs(p-upper_left))
                predictor=(left,above,upper_left)[distances.index(min(distances))]
            else: raise ValueError('Unsupported PNG filter')
            row[x]=(row[x]+predictor)&255
        idx=[v for b in row for v in (b>>4,b&15)][:width] if depth==4 else row
        out.append([palette[i] for i in idx])
        previous=row
    return out

def chunk(kind,data):
    return struct.pack('>I',len(data))+kind+data+struct.pack('>I',binascii.crc32(kind+data))

def generate(source,size,name):
    rows=[]
    for y in range(size):
        sy=min(179,(y*180)//size)
        row=bytearray([0])
        for x in range(size):
            sx=min(179,(x*180)//size)
            row.extend(source[sy][sx])
        rows.append(row)
    result=SIG+chunk(b'IHDR',struct.pack('>IIBBBBB',size,size,8,2,0,0,0))+chunk(b'IDAT',zlib.compress(b''.join(rows),9))+chunk(b'IEND',b'')
    (ROOT/name).write_bytes(result)
    if list(chunks(result))[-1][0]!=b'IEND': raise ValueError('Generated PNG is incomplete')
    print(f'Generated {name} ({size}x{size})')

if __name__=='__main__':
    pixels=source_pixels()
    generate(pixels,192,'walnut-tilted-192-v21.png')
    generate(pixels,512,'walnut-tilted-512-v21.png')
