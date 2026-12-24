# the small shader helpers the realm kit expects
import bpy
from kit import hexc
def nt(name):
    a=bpy.data.materials.new(name);a.use_nodes=True;t=a.node_tree;B=t.nodes['Principled BSDF'];N=lambda k:t.nodes.new(k);L=t.links.new;return a,t,B,N,L
def noise_(N,L,v,sc,d=4):
    n=N('ShaderNodeTexNoise');n.inputs['Scale'].default_value=sc;n.inputs['Detail'].default_value=d;L(v,n.inputs['Vector']);return n.outputs[0]
def col(c): return (*hexc(c),1) if isinstance(c,str) else (c,c,c,1)
def ramp(N,L,f,st):
    r=N('ShaderNodeValToRGB');L(f,r.inputs[0]);e=r.color_ramp.elements
    while len(e)<len(st): e.new(.5)
    for q,(p,c) in zip(e,st): q.position=p;q.color=col(c)
    return r.outputs[0]
def mix(N,L,f,a,b,mode='MIX'):
    m=N('ShaderNodeMix');m.data_type='RGBA';m.blend_type=mode
    for i,x in((0,f),(6,a),(7,b)):
        if isinstance(x,bpy.types.NodeSocket): L(x,m.inputs[i])
        else: m.inputs[i].default_value=x if i==0 else col(x)
    return m.outputs[2]
def bump(N,L,B,h,s,d,prev=None):
    b=N('ShaderNodeBump');b.invert=s<0;b.inputs['Strength'].default_value=min(1,abs(s));b.inputs['Distance'].default_value=d;L(h,b.inputs['Height'])
    if prev: L(prev,b.inputs['Normal'])
    L(b.outputs[0],B.inputs['Normal']);return b.outputs[0]
