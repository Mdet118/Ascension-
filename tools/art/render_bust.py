# Prototype: procedural 3D noble bust rendered with Blender (bpy) for the portrait comparison. Usage: python3 render_bust.py OUTDIR
import bpy,bmesh,math,random,sys,os
from mathutils import Vector
out=sys.argv[1] if len(sys.argv)>1 else '.'
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
def mat(name,col,rough=.6,sss=0,metal=0):
    m=bpy.data.materials.new(name);m.use_nodes=True;b=m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value=(*col,1);b.inputs['Roughness'].default_value=rough;b.inputs['Metallic'].default_value=metal
    if sss:
        b.inputs['Subsurface Weight'].default_value=sss;b.inputs['Subsurface Radius'].default_value=(1.0,.35,.2);b.inputs['Subsurface Scale'].default_value=.08
    return m
def obj_from_bm(bm,name,m):
    me=bpy.data.meshes.new(name);bm.to_mesh(me);bm.free();o=bpy.data.objects.new(name,me);bpy.context.collection.objects.link(o);o.data.materials.append(m)
    for p in me.polygons:p.use_smooth=True
    return o
def head(P):
    bm=bmesh.new();bmesh.ops.create_uvsphere(bm,u_segments=64,v_segments=48,radius=1)
    for v in bm.verts:
        x,y,z=v.co.x,v.co.y,v.co.z   # y is forward (face looks to -y)
        f=-y   # >0 front
        # skull taller than wide, narrower toward the chin, jaw width from P
        sx=.78;sy=.9;sz=1.05
        if z<-.1:
            t=(-.1-z)/.9;sx*=1-t*(.38-P['jaw']);sy*=1-t*.22;z=z*(1.0-t*.08)
        v.co.x=x*sx;v.co.y=y*sy;v.co.z=z*sz
        fx=abs(v.co.x);fz=v.co.z;fy=-v.co.y
        if fy>0:
            # brow ridge, cheekbones, nose, lips, chin
            v.co.y-=P['brow']*math.exp(-((fz-.28)**2)/.012)*math.exp(-fx*fx/.18)*.12
            v.co.y-=.06*math.exp(-((fz+.02)**2)/.03)*math.exp(-((fx-.4)**2)/.03)
            nose=math.exp(-fx*fx/(.012+P['nw']))*math.exp(-((fz-(-.02))**2)/.07)
            v.co.y-=P['nose']*nose*(1+max(0,fz*-1.2))
            v.co.y-=.045*math.exp(-fx*fx/.05)*math.exp(-((fz+.42)**2)/.0035)
            v.co.y-=.03*math.exp(-fx*fx/.04)*math.exp(-((fz+.5)**2)/.003)
            v.co.y-=P['chin']*math.exp(-fx*fx/.05)*math.exp(-((fz+.78)**2)/.012)
            v.co.y+=.05*math.exp(-((fx-.3)**2)/.02)*math.exp(-((fz-.1)**2)/.012)   # eye sockets
            v.co.y+=.035*math.exp(-((fx-.38)**2)/.03)*math.exp(-((fz+.18)**2)/.02)*P['age']  # hollow cheeks
    bm.normal_update()
    o=obj_from_bm(bm,'head',mat('skin',P['skin'],.55,.35));return o
def sphere(name,loc,scale,m,seg=24):
    bm=bmesh.new();bmesh.ops.create_uvsphere(bm,u_segments=seg,v_segments=seg//2,radius=1)
    o=obj_from_bm(bm,name,m);o.location=loc;o.scale=scale;return o
def build(P,path):
    reset();sc=bpy.context.scene
    h=head(P)
    # eyes
    wh=mat('eyew',(.9,.88,.84),.25);iris=mat('iris',P['eye'],.2);dark=mat('pupil',(.01,.01,.01),.1)
    for s in(-1,1):
        sphere('ew',(s*.29,-.74,.16),(.12,.1,.085),wh,20);sphere('ir',(s*.29,-.83,.16),(.062,.03,.062),iris,16);sphere('pu',(s*.29,-.855,.16),(.03,.015,.03),dark,12)
        # eyelids as slightly squashed skin caps
        sphere('lid',(s*.29,-.76,.215),(.13,.105,.05),h.data.materials[0],20)
        sphere('ear',(s*.76,.0,.0),(.07,.11,.2),h.data.materials[0],16)
        # brows
        b=sphere('brow',(s*.3,-.83,.34),(.15,.04,.028),mat('brow',P['hair'],.8),12);b.rotation_euler=(0,s*.18*P['angry'],0)
    # hair cap and beard
    hairm=mat('hair',P['hair'],.75)
    if P['hair_style']!='none':
        hs=sphere('hair',(0,.08,.18),(.84,.92,.9),hairm,32)
        hs.location.z=.2+(.0 if P['hair_style']=='short' else -.05)
    if P['hair_style']=='long':
        for s in(-1,1):sphere('lock',(s*.7,.15,-.35),(.18,.3,.8),hairm,16)
        sphere('back',(0,.35,-.2),(.7,.35,.95),hairm,20)
    if P['beard']:
        sphere('beard',(0,-.38,-.55),(.5,.4,.45),hairm,24);sphere('stache',(0,-.8,-.36),(.2,.06,.045),hairm,12)
    # neck and robe
    sphere('neck',(0,.05,-1.15),(.34,.34,.5),h.data.materials[0],20)
    cloth=mat('robe',P['robe'],.8)
    sh=sphere('shoulders',(0,.05,-1.9),(1.35,.62,.8),cloth,32)
    col=mat('trim',(.78,.6,.22),.3,0,1);sphere('collar',(0,-.05,-1.45),(.55,.42,.16),col,24)
    sphere('pend',(0,-.6,-1.7),(.1,.03,.1),col,12)
    # headgear
    if P['gear']=='crown':
        bm=bmesh.new();bmesh.ops.create_cone(bm,cap_ends=False,segments=32,radius1=.8,radius2=.86,depth=.28);o=obj_from_bm(bm,'band',col);o.location=(0,.05,.78)
        for i in range(8):
            a=i*math.pi/4;bm=bmesh.new();bmesh.ops.create_cone(bm,cap_ends=True,segments=4,radius1=.07,radius2=0,depth=.28);t=obj_from_bm(bm,'pt',col);t.location=(math.cos(a)*.84,.05+math.sin(a)*.84*1.0,1.05)
        sphere('gem',(0,-.9,.8),(.07,.03,.07),mat('gem',(.1,.2,.8),.1),12)
    elif P['gear']=='helm':
        steel=mat('steel',(.55,.57,.6),.28,0,1);sphere('helm',(0,.05,.3),(.9,.98,.88),steel,32)
        bm=bmesh.new();bmesh.ops.create_cube(bm,size=1);n=obj_from_bm(bm,'nasal',steel);n.location=(0,-.85,.0);n.scale=(.05,.03,.4)
        bm=bmesh.new();bmesh.ops.create_cone(bm,cap_ends=False,segments=32,radius1=.92,radius2=.92,depth=.1);r=obj_from_bm(bm,'rim',col);r.location=(0,.04,.3)
        for s in(-1,1):sphere('chk',(s*.78,-.1,-.15),(.08,.3,.3),steel,12)
    # camera and lights
    cam=bpy.data.objects.new('cam',bpy.data.cameras.new('cam'));bpy.context.collection.objects.link(cam);sc.camera=cam
    cam.data.lens=90;cam.location=(.5,-9,-.5);d=Vector((0,0,-.55))-cam.location;cam.rotation_euler=d.to_track_quat('-Z','Y').to_euler()
    def lamp(n,loc,e,col2,size):
        l=bpy.data.lights.new(n,'AREA');l.energy=e;l.color=col2;l.size=size;o=bpy.data.objects.new(n,l);bpy.context.collection.objects.link(o);o.location=loc
        o.rotation_euler=(Vector((0,0,-.3))-Vector(loc)).to_track_quat('-Z','Y').to_euler()
    lamp('key',(-4,-5,3),900,(1,.88,.7),3);lamp('fill',(5,-4,0),180,(.6,.75,1),4);lamp('rim',(2,5,2),500,(1,.8,.6),2)
    w=bpy.data.worlds.new('w');w.use_nodes=True;w.node_tree.nodes['Background'].inputs[0].default_value=(.12,.1,.08,1);w.node_tree.nodes['Background'].inputs[1].default_value=.6;sc.world=w
    sc.render.engine='CYCLES';sc.cycles.samples=40;sc.cycles.use_denoising=True;sc.cycles.device='CPU'
    sc.render.resolution_x=480;sc.render.resolution_y=600;sc.render.filepath=path;sc.render.image_settings.file_format='PNG'
    bpy.ops.render.render(write_still=True)
L=[('lady',dict(skin=(.45,.27,.19),eye=(.15,.1,.05),hair=(.05,.03,.025),hair_style='long',beard=False,robe=(.1,.2,.45),gear='crown',jaw=.22,brow=.6,nw=.004,nose=.1,chin=.06,age=.3,angry=0)),
   ('knight',dict(skin=(.6,.4,.3),eye=(.2,.3,.4),hair=(.3,.27,.25),hair_style='none',beard=True,robe=(.15,.15,.2),gear='helm',jaw=.3,brow=1.0,nw=.008,nose=.14,chin=.1,age=1.0,angry=1)),
   ('heir',dict(skin=(.75,.5,.38),eye=(.2,.35,.2),hair=(.35,.2,.08),hair_style='short',beard=False,robe=(.45,.1,.1),gear='none',jaw=.2,brow=.4,nw=.004,nose=.09,chin=.05,age=0,angry=0))]
for n,P in L:
    build(P,os.path.join(out,n+'.png'));print('done',n,flush=True)
