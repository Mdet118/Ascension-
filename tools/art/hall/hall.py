# Pictures for the Lord Hall: gear, packs, the wax seal and the crown. Blender as the Python package bpy:
#   python hall.py OUTDIR SIZE SAMPLES [name ...]      one transparent PNG each; post.py makes the webp files
import bpy,bmesh,math,sys,random
OUT,SZ,SPP,ONLY=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]),sys.argv[4:];P=math.pi;R=random.Random(5)
bpy.ops.wm.read_factory_settings(use_empty=True);sc=bpy.context.scene;sc.render.engine='CYCLES';sc.cycles.samples=SPP;sc.cycles.use_denoising=True;sc.render.film_transparent=True;sc.render.resolution_x=sc.render.resolution_y=SZ;sc.view_settings.view_transform='Standard';sc.view_settings.look='None';sc.cycles.max_bounces=6
w=bpy.data.worlds.new('w');sc.world=w;w.use_nodes=True;w.node_tree.nodes['Background'].inputs[0].default_value=(.62,.70,.95,1);w.node_tree.nodes['Background'].inputs[1].default_value=.55
def light(loc,e,s,c):
    l=bpy.data.lights.new('a','AREA');l.energy=e;l.size=s;l.color=c;o=bpy.data.objects.new('a',l);o.location=loc;sc.collection.objects.link(o);import mathutils;o.rotation_euler=(-mathutils.Vector(loc)).to_track_quat('-Z','Y').to_euler()
light((-2.6,-3.6,4.2),330,2.2,(1,.9,.74));light((3.6,-2.4,1.2),120,2.5,(.7,.82,1));light((1.2,3.2,3.4),260,1.6,(1,.86,.62))
cam=bpy.data.cameras.new('c');cam.type='ORTHO';cam.ortho_scale=2.35;co=bpy.data.objects.new('c',cam);sc.collection.objects.link(co);sc.camera=co;co.location=(0,-6,1.1);co.rotation_euler=(P/2-math.atan2(1.1,6),0,0)
def hx(c): c=c.lstrip('#');return tuple((int(c[i:i+2],16)/255)**2.2 for i in(0,2,4))+(1,)
M={}
def mat(n,c,metal=0,rough=.5,glow=0,bump=None,bs=1,c2=None):
    if n in M:return M[n]
    m=bpy.data.materials.new(n);m.use_nodes=True;N,L=m.node_tree.nodes,m.node_tree.links;b=N['Principled BSDF'];b.inputs['Base Color'].default_value=hx(c);b.inputs['Metallic'].default_value=metal;b.inputs['Roughness'].default_value=rough
    if glow:b.inputs['Emission Color'].default_value=hx(c);b.inputs['Emission Strength'].default_value=glow
    if bump:
        t=N.new('ShaderNodeTexCoord');mp=N.new('ShaderNodeMapping');mp.inputs['Scale'].default_value=(bs,)*3;L.new(t.outputs['Object'],mp.inputs[0])
        if bump=='noise':x=N.new('ShaderNodeTexNoise');x.inputs['Detail'].default_value=6;o=x.outputs[0]
        elif bump=='cells':x=N.new('ShaderNodeTexVoronoi');x.feature='DISTANCE_TO_EDGE';o=x.outputs[0]
        else:x=N.new('ShaderNodeTexWave');x.wave_type='BANDS';x.bands_direction='DIAGONAL';o=x.outputs[1]
        L.new(mp.outputs[0],x.inputs[0]);bu=N.new('ShaderNodeBump');bu.inputs['Strength'].default_value=.45;bu.inputs['Distance'].default_value=.03;L.new(o,bu.inputs['Height']);L.new(bu.outputs[0],b.inputs['Normal'])
        if c2:r=N.new('ShaderNodeMix');r.data_type='RGBA';r.inputs[6].default_value=hx(c);r.inputs[7].default_value=hx(c2);L.new(o,r.inputs[0]);L.new(r.outputs[2],b.inputs['Base Color'])
    M[n]=m;return m
gold=lambda:mat('gold','#f0b63c',1,.24);brass=lambda:mat('brass','#c98f3a',1,.35);steel=lambda:mat('steel','#dfe6ee',1,.2);iron=lambda:mat('iron','#8f979f',1,.42,0,'noise',9);wood=lambda:mat('wood','#8a5630',0,.6,0,'noise',5,'#5f381d');leather=lambda:mat('leather','#8a5230',0,.55,0,'noise',14,'#6a3a20');dark=lambda:mat('dark','#3a2a24',0,.6);red=lambda:mat('gem','#e0243a',0,.08,.35);blue=lambda:mat('blue','#2f5fc4',0,.55);bone=lambda:mat('bone','#f0e4c8',0,.45,0,'noise',7,'#cdb98e')
def add(me,m,loc=(0,0,0),rot=(0,0,0),s=(1,1,1),smooth=True,bev=0,sub=0):
    o=bpy.data.objects.new('x',me);sc.collection.objects.link(o);o.location=loc;o.rotation_euler=rot;o.scale=s;me.materials.append(m)
    if smooth:
        for p in me.polygons:p.use_smooth=True
    if bev:b=o.modifiers.new('b','BEVEL');b.width=bev;b.segments=3;b.limit_method='ANGLE'
    if sub:u=o.modifiers.new('s','SUBSURF');u.levels=u.render_levels=sub
    return o
def lathe(m,pr,loc=(0,0,0),rot=(0,0,0),s=(1,1,1),n=48,wob=0):
    b=bmesh.new();rings=[[b.verts.new((r*math.cos(i/n*2*P)*(1+wob*math.sin(i*1.7)*math.cos(i*.6)),r*math.sin(i/n*2*P)*(1+wob*math.sin(i*1.7)*math.cos(i*.6)),z))for i in range(n)]for r,z in pr]
    for a,c in zip(rings,rings[1:]):
        for i in range(n):b.faces.new((a[i],a[(i+1)%n],c[(i+1)%n],c[i]))
    b.faces.new(list(reversed(rings[0])));b.faces.new(rings[-1]);me=bpy.data.meshes.new('l');b.to_mesh(me);return add(me,m,loc,rot,s)
def ball(m,loc,s,rot=(0,0,0),sub=4):
    b=bmesh.new();bmesh.ops.create_icosphere(b,subdivisions=sub,radius=1);me=bpy.data.meshes.new('b');b.to_mesh(me);return add(me,m,loc,rot,s)
def box(m,loc,s,rot=(0,0,0),bev=.03,sub=0):
    b=bmesh.new();bmesh.ops.create_cube(b,size=1);bmesh.ops.scale(b,vec=s,verts=b.verts);me=bpy.data.meshes.new('b');b.to_mesh(me);return add(me,m,loc,rot,(1,1,1),True,bev,sub)
def poly(m,pts,t=.06,loc=(0,0,0),rot=(0,0,0),bev=.018,ridge=0,s=(1,1,1)):   # points are x,z; ridge: a blade that is thick in the middle
    b=bmesh.new()
    if ridge:
        a=[b.verts.new((x,0,z))for x,z in pts];cx=sum(p[0]for p in pts)/len(pts);z0,z1=min(p[1]for p in pts),max(p[1]for p in pts)
        for q in(-1,1):
            u=[b.verts.new((ridge*0+cx,q*t/2,z0+(z1-z0)*k))for k in(.0,.35,.8)]
            n=len(a);lo=min(range(n),key=lambda i:pts[i][1]);
            for i in range(n):
                p1,p2=a[i],a[(i+1)%n];z=(p1.co.z+p2.co.z)/2;c=u[0]if z<z0+(z1-z0)*.12 else u[1]if z<z0+(z1-z0)*.6 else u[2]
                try:b.faces.new((p1,p2,c)if q>0 else(p2,p1,c))
                except ValueError:pass
        bmesh.ops.holes_fill(b,edges=b.edges);bmesh.ops.recalc_face_normals(b,faces=b.faces);me=bpy.data.meshes.new('p');b.to_mesh(me);return add(me,m,loc,rot,s,False)
    v=[b.verts.new((x,-t/2,z))for x,z in pts];f=b.faces.new(v);e=bmesh.ops.extrude_face_region(b,geom=[f]);bmesh.ops.translate(b,vec=(0,t,0),verts=[q for q in e['geom']if isinstance(q,bmesh.types.BMVert)]);bmesh.ops.recalc_face_normals(b,faces=b.faces);me=bpy.data.meshes.new('p');b.to_mesh(me);return add(me,m,loc,rot,s,False,bev)
def tube(m,pts,r,loc=(0,0,0),rot=(0,0,0),closed=False,cyc=16):
    c=bpy.data.curves.new('c','CURVE');c.dimensions='3D';c.bevel_depth=1;c.bevel_resolution=6;c.use_fill_caps=True;c.resolution_u=10;s=c.splines.new('NURBS');s.points.add(len(pts)-1);s.use_endpoint_u=not closed;s.use_cyclic_u=closed;s.order_u=3
    for i,(p,q)in enumerate(zip(pts,s.points)):q.co=(*p,1);q.radius=r[i]if isinstance(r,(list,tuple))else r
    c.materials.append(m);o=bpy.data.objects.new('t',c);sc.collection.objects.link(o);o.location=loc;o.rotation_euler=rot;return o
def ring(m,Rr,r,loc=(0,0,0),rot=(0,0,0),s=(1,1,1)):
    o=tube(m,[(Rr*math.cos(i/16*2*P),Rr*math.sin(i/16*2*P),0)for i in range(16)],r,loc,rot,True);o.scale=s;return o
def turn(a,ax='Y',z=0,sc_=1):                                          # turn everything that was built
    import mathutils;Q=mathutils.Matrix.Translation((0,0,z))@mathutils.Matrix.Rotation(a,4,ax)@mathutils.Matrix.Scale(sc_,4)
    for o in sc.objects:
        if o.type in('MESH','CURVE'):o.matrix_basis=Q@o.matrix_basis
def crown_(m,g,k=1,loc=(0,0,0),t=.05):poly(m,[(-.3*k,-.18*k),(.3*k,-.18*k),(.36*k,.16*k),(.17*k,0),(0,.26*k),(-.17*k,0),(-.36*k,.16*k)],t,loc,(0,0,0),.012);[ball(g,(loc[0]+x*k,loc[1]-t*.2,loc[2]+z*k),(.045*k,)*3)for x,z in((-.36,.19),(0,.3),(.36,.19))]
# ---- gear
def sword(bl,gr,gu,w=.12,L=1.25,curve=0,po=None):
    pts=[(-w,0),(w,0),(w*.92+curve*.3,L*.5),(w*.75+curve*.8,L*.8),(curve*1.15,L),(-w*.75+curve*.7,L*.8),(-w*.92+curve*.25,L*.5)]
    if curve:poly(bl,pts,.05,(0,0,-.15),(0,0,0),.02)
    else:poly(bl,pts,.1,(0,0,-.15),(0,0,0),0,1)
    box(gu,(0,0,-.19),(.56,.12,.09),(0,0,0),.035);[ball(gu,(x,0,-.19),(.065,)*3)for x in(-.29,.29)];lathe(gr,[(.045,-.62),(.058,-.5),(.05,-.4),(.058,-.3),(.05,-.22)]);[ring(dark(),.056,.012,(0,0,-.56+i*.07))for i in range(5)];ball(po or gu,(0,0,-.68),(.085,)*3)
D={}
def item(f):D[f.__name__.replace('_','-',1)]=f;return f
@item
def w_old():sword(mat('worn','#b9bfc2',1,.48,0,'noise',10),wood(),brass());turn(.72,'Y',-.05)
@item
def w_ash():lathe(wood(),[(.06,-.8),(.1,-.72),(.085,-.3),(.1,.1),(.085,.5),(.1,.72),(.075,.8)]);[ring(leather(),.092,.03,(0,0,-.35+i*.072),(.16,0,0))for i in range(10)];lathe(brass(),[(.02,-.98),(.1,-.94),(.13,-.86),(.1,-.76)]);lathe(brass(),[(.12,.7),(.15,.78),(.12,.88)]);tube(mat('tie','#c23a2c',0,.6),[(.09,-.05,.38),(.28,-.1,.2),(.24,-.12,-.05),(.36,-.1,-.25)],[.03,.03,.026,.01]);turn(.7)
@item
def w_steel():sword(steel(),leather(),mat('gun','#5f6a78',1,.3),.14,1.3,0,mat('gun','#5f6a78',1,.3));box(mat('hot','#ff8a3a',0,.4,1.2),(0,-.06,-.19),(.12,.05,.05));turn(.72,'Y',-.05)
@item
def w_swift():sword(mat('jade','#c8f5dc',1,.16),mat('gr','#2f7a58',0,.5),gold(),.085,1.32,.3);tube(mat('wind','#9fffd0',0,.4,1.4),[(-.5,-.1,.1),(-.25,-.12,.4),(.0,-.12,.5),(.28,-.12,.95)],[.004,.018,.016,.003]);tube(mat('wind','#9fffd0',0,.4,1.4),[(.1,-.12,-.05),(.36,-.12,.25),(.5,-.12,.6),(.62,-.12,.8)],[.004,.016,.014,.003]);turn(.62,'Y',-.08)
@item
def w_frost():
    ic=mat('ice','#8fdcff',0,.06,1.1);sword(ic,mat('gun','#3f5f8a',1,.3),steel(),.13,1.3)
    for x,z,a,h in((-.16,.15,-.5,.34),(.17,.35,.45,.3),(-.14,.62,-.4,.26),(.12,.82,.4,.2),(.2,-.02,.9,.24),(-.22,-.06,-.9,.2)):lathe(ic,[(.07,0),(.085,h*.3),(.005,h)],(x*.6,-.03,z-.15),(0,a,0),(1,1,1),6)
    turn(.72,'Y',-.05)
@item
def w_king():
    sword(mat('kblade','#ffdf8a',1,.14,.25),mat('kred','#8f1f2a',0,.5),gold(),.15,1.3,0,red());ball(red(),(0,-.07,-.19),(.06,.05,.06));f=mat('flame','#ff7a18',0,.5,2.4);f2=mat('flame2','#ffd050',0,.5,2.6)
    for i,(x,z)in enumerate(((-.17,.1),(.19,.28),(-.18,.5),(.17,.72),(-.13,.9),(.05,1.12))):tube(f if i%2 else f2,[(x*.5,-.04,z-.2),(x*1.3,-.08,z-.02),(x*1.1,-.06,z+.16),(x*1.6,-.05,z+.33)],[.05,.06,.035,.003])
    turn(.72,'Y',-.05)
dome=lambda m,h=.62,r=.6:lathe(m,[(r,-.1),(r*1.0,.05),(r*.93,.25*h/.62),(r*.72,.46*h/.62),(r*.4,.58*h/.62),(r*.08,h),(.01,h)])
def face():lathe(dark(),[(.5,-.52),(.53,-.3),(.55,-.08)],(0,.05,0))
@item
def h_pot():
    o=lathe(iron(),[(.78,-.12),(.8,-.09),(.56,-.02),(.55,.12),(.5,.34),(.33,.5),(.06,.56),(.01,.56)]);ball(mat('dent','#7b848c',1,.5),(.28,-.42,.22),(.13,.05,.1),(0,0,.4));[ball(brass(),(.56*math.cos(a),.56*math.sin(a),.02),(.035,)*3)for a in[-P/2+i*.5 for i in(-2,-1,0,1,2)]];tube(leather(),[(-.5,-.1,-.12),(-.45,-.25,-.5),(0,-.3,-.72),(.45,-.25,-.5),(.5,-.1,-.12)],.035);turn(.12,'Y',.05)
@item
def h_hood():
    c=mat('wool','#7a6446',0,.9,0,'noise',16,'#5f4c33');lathe(c,[(.68,-.62),(.6,-.4),(.5,-.2),(.56,.05),(.5,.32),(.34,.52),(.16,.74),(.03,.92)],(0,.04,0),(.18,0,0));lathe(mat('shade','#1c1512',0,1),[(.02,-.34),(.3,-.28),(.36,0),(.26,.26),(.02,.32)],(0,-.36,.02),(0,0,0),(1,.55,1));ring(c,.4,.075,(0,-.4,.0),(P/2,0,0),(.92,1.06,1));box(brass(),(0,-.52,-.44),(.16,.05,.16),(0,.78,0),.03);tube(leather(),[(-.3,-.5,-.42),(0,-.56,-.46),(.3,-.5,-.42)],.03)
@item
def h_horn():
    dome(mat('bronze','#b08a5a',1,.38),.6,.56);ring(brass(),.575,.05,(0,0,-.06));box(brass(),(0,-.58,-.2),(.1,.05,.36))
    for q in(-1,1):
        S=[(q*.4,.05,.3)]+[(q*(.62+(.31-.017*i)*math.sin(i*.52-.5)),-.06-.035*i,.02+(.33-.018*i)*math.cos(i*.52-.5))for i in range(1,14)];tube(bone(),S,[.15-.0105*i for i in range(14)]);[ring(mat('gro','#cdb98e',0,.6),.142-.0105*i,.012,S[i],(0,q*(i*.52-.5+P/2),0))for i in range(2,11)]
    turn(0,'Y',.06)
@item
def h_hawk():
    dome(mat('hk','#c9a45c',1,.32),.62,.52);ring(gold(),.535,.045,(0,0,-.06));lathe(gold(),[(.1,0),(.07,.14),(.005,.34)],(0,-.5,.18),(2.1,0,0),(1,1,1),12);[ball(dark(),(q*.17,-.47,.26),(.05,.03,.05))for q in(-1,1)]
    for q in(-1,1):
        for i in range(5):poly(mat('fw','#f4ecd8',0,.6)if i%2 else mat('fb','#a8804a',0,.6),[(0,-.06),(.32,.02),(.62-.05*i,.2),(.3,.13),(0,.07)],.03,(q*(.44-.01*i),-.05+.04*i,.02+i*.09),(0,-q*.0-(.35+.16*i)*q if q>0 else(.35+.16*i),0),.008,0,(q,1,1))
    turn(0,'Y',-.05)
@item
def h_crown():ring(mat('silver','#e8eef8',1,.14),.62,.05,(0,0,-.12),(.28,0,0));ring(mat('silver','#e8eef8',1,.14),.62,.03,(0,0,.0),(.28,0,0));mo=mat('moon','#cfe6ff',.3,.2,.45);poly(mo,[(.3*math.sin(a),.3*math.cos(a))for a in[.75+i*(2*P-1.5)/22 for i in range(23)]]+[(.235*math.sin(a),.09+.235*math.cos(a))for a in[2*P-1.0-i*(2*P-2.0)/22 for i in range(23)]],.08,(0,-.62,.2),(0,0,0),.02);ball(mat('st','#ffffff',0,.2,2.2),(0,-.64,.3),(.05,.03,.05));[ball(mo,(q*.33,-.56,.02),(.05,.04,.07))for q in(-1,1)];[tube(mat('silver','#e8eef8',1,.14),[(q*.2,-.62,-.02),(q*.34,-.58,.16),(q*.46,-.44,.12)],[.025,.022,.006])for q in(-1,1)];turn(0,'Y',-.05,1.1)
@item
def h_sun():
    lathe(gold(),[(.6,-.34),(.63,-.32),(.62,-.08),(.64,-.04),(.58,-.04),(.56,-.32)]);g=mat('sung','#ffd23c',1,.2,.55)
    for i in range(13):a=i/13*2*P-P/2;h=.62 if i%2==0 else .38;lathe(g,[(.085,0),(.06,h*.5),(.004,h)],(.6*math.cos(a),.6*math.sin(a),-.06),(-.22*math.sin(a),.22*math.cos(a),0),(1,1,1),4)
    for i in range(13):a=(i+.5)/13*2*P-P/2;ball(red()if i%2 else mat('bg','#3f8cff',0,.08,.4),(.635*math.cos(a),.635*math.sin(a),-.19),(.05,)*3)
    ball(mat('core','#fff0b0',0,.3,3),(0,-.64,.0),(.1,.06,.1));turn(.0,'Y',-.03,1.02)
def coat(m,tr,sh=None):
    lathe(m,[(.5,-.78),(.52,-.7),(.46,-.4),(.44,-.2),(.55,.12),(.6,.35),(.5,.55),(.26,.66),(.24,.72)],(0,0,0),(0,0,0),(1,.62,1));ring(tr,.25,.045,(0,0,.7),(0,0,0),(1,.66,1));ring(tr,.51,.04,(0,0,-.74),(0,0,0),(1,.63,1));ring(dark(),.46,.055,(0,0,-.34),(0,0,0),(1,.64,1));box(tr,(0,-.3,-.34),(.17,.06,.15),(0,0,0),.03)
    for q in(-1,1):ball(sh or m,(q*.6,0,.4),(.25,.25,.22));ball(sh or m,(q*.67,0,.24),(.2,.21,.16))
@item
def a_quilt():
    m=mat('quilt','#c89a62',0,.9);coat(m,mat('cr','#f0ddb0',0,.8))
    for i in range(-6,7):
        for q in(-1,1):
            p=[]
            for k in range(17):
                z=-.66+k*.075;x=i*.15+q*(z)*.55
                if abs(x)<.46 and z<.54:rr=(.6-.05*abs(z-.35)/.2 if z>.12 else .44+max(0,-z-.3)*.17+max(0,z+.2)*.36)*1.015;y=-.62*math.sqrt(max(0,rr*rr-x*x));p.append((x,y-.012,z))
            if len(p)>1:tube(mat('stitch','#8a5f34',0,.8),p,.011)
@item
def a_leather():coat(leather(),brass());[tube(mat('lace','#e0c088',0,.7),[(-.1,-.37-.03*(i>2),-.1+i*.12),(.1,-.38-.03*(i>2),-.02+i*.12)],.016)for i in range(5)];[tube(mat('lace','#e0c088',0,.7),[(.1,-.37-.03*(i>2),-.1+i*.12),(-.1,-.38-.03*(i>2),-.02+i*.12)],.016)for i in range(5)]
def scales(m,m2,z0=-.62,z1=.5,n=15,r=.075):
    k=0;z=z1
    while z>z0:
        rr=.6-.05*abs(z-.35)/.2 if z>.12 else .44+max(0,-z-.3)*.17+max(0,z+.2)*.36
        for i in range(n):
            a=-P+(i+.5*(k%2))*P/(n-1)
            if -P<=a<=0:ball(m if(i+k)%3 else m2,(rr*1.01*math.cos(a),rr*.635*math.sin(a),z),(r,r*.45,r*1.25),(.35,0,a+P/2),2)
        z-=.115;k+=1
@item
def a_chain():
    m=mat('mail','#a8b2bd',1,.38);coat(m,brass());lk=mat('link','#d2dae2',1,.25);k=0;z=.5
    while z>-.68:
        rr=.6-.05*abs(z-.35)/.2 if z>.12 else .44+max(0,-z-.3)*.17+max(0,z+.2)*.36
        for i in range(17):
            a=-P+(i+.5*(k%2))*P/16
            if -P<=a<=0:ring(lk,.043,.0135,(rr*1.0*math.cos(a),rr*.63*math.sin(a),z),(P/2+(.4 if k%2 else -.4),0,a+P/2))
        z-=.075;k+=1
@item
def a_scale():coat(mat('eel','#2f7a6c',.2,.35),gold(),mat('eel2','#58b09c',.35,.25));scales(mat('eel2','#58b09c',.35,.25),mat('eel3','#8fd8c0',.35,.22))
@item
def a_plate():coat(steel(),gold());box(gold(),(0,-.365,.12),(.05,.04,.75),(-.12,0,0),.015);poly(blue(),[(-.17,.13),(.17,.13),(.16,-.06),(0,-.2),(-.16,-.06)],.04,(0,-.4,.22),(-.05,0,0));crown_(gold(),gold(),.32,(0,-.43,.22),.03);[ring(gold(),.2,.03,(q*.62,-.02,.3),(0,q*.9,0))for q in(-1,1)]
@item
def a_dragon():
    coat(mat('dr0','#6a1a20',.3,.4),gold(),mat('dr1','#c2383a',.35,.22));scales(mat('dr1','#c2383a',.35,.22),mat('dr2','#ff8a3a',.3,.2,.45),-.62,.5,13,.09)
    for q in(-1,1):[lathe(bone(),[(.06,0),(.045,.14),(.004,.3)],(q*(.5+i*.1),-.02,.55-.06*i),(0,q*(.25+.3*i),0),(1,1,1),10)for i in range(3)]
    ball(mat('drg','#ffb43a',0,.1,2.2),(0,-.42,.3),(.09,.06,.11))
@item
def c_clover():
    g=mat('leaf','#46a84a',0,.45);
    for i in range(4):
        a=i*P/2+P/4;h=[(0,0),(.1,.16),(.27,.27),(.24,.45),(.1,.5),(0,.4),(-.1,.5),(-.24,.45),(-.27,.27),(-.1,.16)];poly(g,h,.09,(0,0,.18),(0,a,0),.035);tube(mat('vein','#a8e08a',0,.5),[(.04*math.sin(a),-.06,.18+.04*math.cos(a)),(.3*math.sin(a),-.06,.18+.3*math.cos(a))],[.014,.005])
    tube(mat('stem','#2f7a34',0,.5),[(0,0,.16),(.05,0,-.2),(-.06,0,-.5),(.06,0,-.8)],[.04,.04,.036,.03]);ball(mat('dew','#ffffff',0,.02,.5),(.2,-.08,.42),(.045,.03,.045))
@item
def c_boots():
    lathe(gold(),[(.56,-.5),(.6,-.44),(.5,-.34),(.42,-.05),(.36,.2),(.2,.36),(.06,.4),(.01,.4)]);ring(brass(),.47,.022,(0,0,-.24));ring(brass(),.385,.018,(0,0,.13));ball(brass(),(0,-.05,-.58),(.12,)*3);ring(gold(),.1,.03,(0,0,.5),(P/2,0,0));r=mat('rib','#c8322e',0,.55);[poly(r,[(0,0),(q*.36,.17),(q*.42,-.06)],.07,(0,-.06,.44),(0,0,0),.03)for q in(-1,1)];[poly(r,[(0,0),(q*.26,-.4),(q*.13,-.42),(q*.1,-.3)],.05,(0,-.1,.44),(-.12,0,0),.02)for q in(-1,1)];ball(r,(0,-.12,.44),(.08,.07,.08));turn(.16)
def chain_(z=.3):
    for q in(-1,1):[ring(gold(),.055,.016,(q*(.16+.42*math.sin(i*.16)),.02,z+i*.092),(P/2 if i%2 else 0,0,q*.3)if i%2 else(P/2,0,0))for i in range(8)]
@item
def c_heart():chain_(.22);h=[(0,-.58),(.36,-.18),(.47,.06),(.42,.26),(.24,.34),(.08,.28),(0,.17),(-.08,.28),(-.24,.34),(-.42,.26),(-.47,.06),(-.36,-.18)];poly(gold(),[(x*1.16,z*1.14-.02)for x,z in h],.12,(0,.04,-.08),(0,0,0),.045);o=poly(red(),h,.2,(0,-.06,-.08),(0,0,0),.09);ball(mat('hl','#ffd0d8',0,.1,.8),(-.2,-.19,.06),(.075,.02,.05),(0,.5,0))
@item
def c_ring():ring(gold(),.52,.085,(0,0,-.2),(P/2,0,.35));ring(brass(),.52,.03,(0,-.075,-.2),(P/2,0,.35));lathe(gold(),[(.16,0),(.25,.12),(.24,.18)],(0,0,.3));lathe(mat('em','#28c86a',0,.05,.4),[(.05,-.08),(.24,.12),(.2,.24),(.12,.27)],(0,0,.4),(0,0,.2),(1,1,1),8);tube(steel(),[(-.62,-.35,-.62),(.58,-.35,.0)],.016);lathe(steel(),[(.06,0),(.004,.2)],(.58,-.35,.0),(0,1.12,0),(1,.4,1),4)
@item
def c_stone():
    m=mat('rock','#8f949e',0,.85,0,'noise',6,'#6f737d');b=ball(m,(0,0,0),(.62,.34,.72),(0,.12,0),5);d=bpy.data.textures.new('n','CLOUDS');d.noise_scale=.7;q=b.modifiers.new('d','DISPLACE');q.texture=d;q.strength=.18;g=mat('rune','#7fe8ff',0,.3,2.6);[tube(g,p,.026)for p in([(-.2,-.41,-.28),(-.2,-.44,.3)],[(-.2,-.44,.28),(.18,-.43,.05)],[(.18,-.43,.05),(-.2,-.44,-.05)],[(.05,-.44,-.02),(.24,-.4,-.32)])]
@item
def c_phoenix():
    q=[mat('ph%d'%i,c,0,.45,g)for i,(c,g)in enumerate((('#ffd24a',1.0),('#ff9a2a',.8),('#f0501e',.6),('#c8262a',.35)))];S=[(-.42+.9*t-.25*math.sin(t*P)*.6,-.95+1.8*t)for t in[i/14 for i in range(15)]]
    for i in range(3,14):
        t=i/14;x,z=S[i];a=math.atan2(S[min(14,i+1)][0]-S[i-1][0],S[min(14,i+1)][1]-S[i-1][1]);L=.5*math.sin((t-.12)*P*.93)+.1
        for s in(-1,1):poly(q[min(3,int(abs(t-1)*4.2))],[(0,0),(s*L*.45,.1),(s*L,.36),(s*L*.5,.27),(0,.17)],.03,(x,-.01*i,z),(0,a,0),.008)
    tube(mat('sh','#fff0c0',0,.4,.5),[(x,-.1,z)for x,z in S],[.03]*5+[.024]*6+[.012]*4);ball(q[0],(S[13][0]-.02,-.16,S[13][1]-.16),(.12,.04,.17),(0,.35,0));ball(mat('eye','#c8262a',0,.3,.6),(S[13][0]-.02,-.19,S[13][1]-.17),(.055,.03,.08),(0,.35,0));turn(0,'Y',.0,.84)
# ---- packs, seals and crowns
def wax(m,r=.3,loc=(0,-.28,0)):lathe(m,[(r*1.0,0),(r*1.06,.03),(r*1.02,.075),(r*.84,.08),(r*.8,.055),(.01,.055)],loc,(P/2,0,0),(1,1,1),40,.05)
def pack(c,c2,wx,em):
    m=mat('pk',c,.25,.42,0,'noise',2.5,c2);b=box(m,(0,0,0),(1.12,.3,1.62),(0,0,0),.07);b.modifiers.new('s','SUBSURF').levels=1;
    b=bmesh.new();n=22;g=[[b.verts.new((-.53+1.06*i/n,-.15-.13*math.sin(P*i/n)**.6*math.sin(P*j/n)**.6,-.76+1.52*j/n))for i in range(n+1)]for j in range(n+1)]
    for j in range(n):
        for i in range(n):b.faces.new((g[j][i],g[j][i+1],g[j+1][i+1],g[j+1][i]))
    me=bpy.data.meshes.new('f');b.to_mesh(me);add(me,m)
    for z in(-.8,.8):box(gold(),(0,-.02,z),(1.2,.34,.13),(0,0,0),.035);[box(brass(),(-.54+i*.09,-.19,z),(.028,.03,.11),(0,0,0),.008)for i in range(13)]
    for q in(-1,1):tube(gold(),[(q*.5,-.17,-.74),(q*.42,-.27,-.35),(q*.42,-.27,.35),(q*.5,-.17,.74)],.017)
    tube(gold(),[(0,-.29,-.74),(0,-.315,-.3)],.022);tube(gold(),[(0,-.315,.3),(0,-.29,.74)],.022);r=mat('rb','#f3e6c4',0,.6);[poly(r,[(-.07,0),(.07,0),(.1,-.44),(0,-.36),(-.1,-.44)],.02,(q*.1,-.31,-.2),(0,-q*.25,0),.006)for q in(-1,1)];wax(mat('wx',wx,0,.32),.34,(0,-.29,.0));em();turn(.1,'Z',0,1.02)
g2=lambda:mat('emb','#ffe39a',1,.2,.15)
@item
def pk_daily():pack('#f0dcae','#d8b878','#c2282a',lambda:([lathe(g2(),[(.03,0),(.004,.12)],(.15*math.cos(i*P/4),-.37,.15*math.sin(i*P/4)),(0,P/2-i*P/4,0),(1,.5,1),6)for i in range(8)],ball(g2(),(0,-.36,0),(.11,.05,.11))))
@item
def pk_noble():pack('#2f55c0','#1f3a94','#c2282a',lambda:crown_(g2(),g2(),.6,(0,-.375,-.01),.04))
def em_sword():[(poly(g2(),[(-.035,-.05),(.035,-.05),(.035,.2),(0,.26),(-.035,.2)],.04,(0,-.375,0),(0,a,0),.008),box(g2(),(-.07*math.sin(a),-.375,-.07*math.cos(a)),(.17,.04,.035),(0,a,0),.01),box(g2(),(-.15*math.sin(a),-.375,-.15*math.cos(a)),(.035,.04,.13),(0,a,0),.01))for a in(-.75,.75)]
@item
def pk_gear():pack('#a8342c','#7a2020','#2f3a52',em_sword)
@item
def pk_skill():pack('#6a3fae','#4a2a80','#1f8a7a',lambda:poly(g2(),[(r_*math.sin(i*P/5),r_*math.cos(i*P/5))for i in range(10)for r_ in[.25 if i%2==0 else .11]],.05,(0,-.375,0),(0,0,0),.012))
@item
def seal():lathe(mat('wxr','#d02a2c',0,.28),[(.01,0),(.86,0),(.95,.08),(.93,.2),(.74,.24),(.7,.17),(.01,.17)],(0,.1,0),(P/2,0,0),(1,1,1),40,.055);crown_(mat('wxl','#ee5048',0,.26),mat('wxl','#ee5048',0,.26),1.25,(0,-.1,-.06),.08)
@item
def crown():lathe(brass(),[(.01,0),(.9,0),(.95,.05),(.95,.15),(.9,.2),(.8,.2),(.77,.15),(.01,.15)],(0,.1,0),(P/2,0,0),(1,1,1),64);crown_(gold(),gold(),1.42,(0,-.09,-.08),.1);[ball(red()if x==0 else mat('bg','#3f8cff',0,.08,.4),(x,-.15,-.22),(.06,.04,.06))for x in(-.24,0,.24)]
import time
for n,f in D.items():
    if ONLY and n not in ONLY:continue
    for o in list(sc.objects):
        if o.type in('MESH','CURVE'):bpy.data.objects.remove(o,do_unlink=True)
    M.clear();t=time.time();f();cam.ortho_scale=2.02 if n.startswith(('pk','seal','crown'))else 2.05;sc.render.filepath=OUT+'/'+n+'.png';bpy.ops.render.render(write_still=True);print('made',n,round(time.time()-t,1),flush=True)
