import OpenEXR,numpy as np
def read(p):
    f=OpenEXR.File(p);d={}
    for part in f.parts:
        for k,c in part.channels.items(): d[k]=c.pixels.astype('float32')
    return d
