# Agronomist drone «Шмель»: builds the model, bakes AO into vertex colours, exports drone.glb + preview.
# Run inside Blender 5 (Scripting tab, MCP, or: blender -b -P drone.py). Creates its own scene.
import bpy, bmesh, math
from mathutils import Vector
import os, tempfile
W = os.path.join(tempfile.gettempdir(), 'miniplant-bake').replace(os.sep, '/') + '/'
os.makedirs(W, exist_ok=True)
sc=bpy.data.scenes.new('DRONE'); bpy.context.window.scene=sc
col=sc.collection
def mat(n,c,m=0,r=.5,e=0):
    x=bpy.data.materials.new(n); x.use_nodes=True; b=x.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value=(*c,1); b.inputs['Metallic'].default_value=m; b.inputs['Roughness'].default_value=r
    if e: b.inputs['Emission Color'].default_value=(*c,1); b.inputs['Emission Strength'].default_value=e
    return x
SH=mat('shell',(.80,.74,.62),.05,.38); OR=mat('orange',(.86,.18,.04),.1,.42); DK=mat('dark',(.02,.026,.025),.3,.5)
MT=mat('metal',(.45,.47,.45),.85,.32); EY=mat('eye',(.25,.95,.7),0,.2,3); GL=mat('lens',(.01,.02,.025),.2,.05); FN=mat('fan',(.05,.06,.06),.2,.45)
def new(name,me): 
    o=bpy.data.objects.new(name,me); col.objects.link(o); return o
def finish(o,m,bev=0,sub=0):
    o.data.materials.append(m)
    if bev:
        b=o.modifiers.new('b','BEVEL'); b.width=bev; b.segments=2; b.limit_method='ANGLE'; b.angle_limit=.6
    if sub: s=o.modifiers.new('s','SUBSURF'); s.levels=sub; s.render_levels=sub
    for p in o.data.polygons: p.use_smooth=True
    return o
def lathe(name,prof,seg,m,loc=(0,0,0),scale=(1,1,1),rot=(0,0,0),bev=0):
    bm=bmesh.new(); rows=[]
    for r,z in prof:
        if r<1e-5: rows.append([bm.verts.new((0,0,z))])
        else: rows.append([bm.verts.new((r*math.cos(2*math.pi*i/seg),r*math.sin(2*math.pi*i/seg),z)) for i in range(seg)])
    for a,b in zip(rows,rows[1:]):
        for i in range(seg):
            j=(i+1)%seg
            v=[a[i%len(a)],a[j%len(a)],b[j%len(b)],b[i%len(b)]]; u=[]
            for q in v:
                if q not in u: u.append(q)
            if len(u)>2: bm.faces.new(u)
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces)
    me=bpy.data.meshes.new(name); bm.to_mesh(me); o=new(name,me); o.location=loc; o.scale=scale; o.rotation_euler=rot
    return finish(o,m,bev)
def cube(name,size,loc,m,rot=(0,0,0),bev=.004):
    bm=bmesh.new(); bmesh.ops.create_cube(bm,size=1)
    for v in bm.verts: v.co=Vector((v.co.x*size[0],v.co.y*size[1],v.co.z*size[2]))
    me=bpy.data.meshes.new(name); bm.to_mesh(me); o=new(name,me); o.location=loc; o.rotation_euler=rot
    return finish(o,m,bev)
# front is -Y in Blender => +Z in three.js
def ell(r,h,n=9,a=-90,b=90): return [(r*math.cos(math.radians(a+(b-a)*i/n)),h*math.sin(math.radians(a+(b-a)*i/n))) for i in range(n+1)]
lathe('body_low',ell(.118,.062,7,-90,0),28,DK,scale=(1,1.22,1))
lathe('belt',[(.118,-.004),(.1235,-.002),(.1235,.012),(.118,.014)],28,OR,scale=(1,1.22,1))
lathe('body_top',ell(.118,.074,8,0,90),28,SH,loc=(0,0,.013),scale=(1,1.22,1))
cube('spine',(.034,.17,.012),(0,.015,.083),OR,(math.radians(3),0,0),.005)
cube('vent1',(.05,.006,.006),(0,.128,.048),DK); cube('vent2',(.05,.006,.006),(0,.134,.036),DK)
# visor + eyes
lathe('visor',ell(.052,.03,6,0,90),24,GL,loc=(0,-.122,.022),scale=(1.35,.85,1),rot=(math.radians(82),0,0))
for s in(-1,1): lathe('eye%d'%s,ell(.0135,.007,4,0,90),14,EY,loc=(s*.028,-.1475,.028),rot=(math.radians(84),0,0))
# arms with ducted rotors
for i,(sx,sy) in enumerate([(1,-1),(-1,-1),(1,1),(-1,1)]):
    cx,cy=sx*.215,sy*.185
    ang=math.atan2(cy-sy*.06,cx-sx*.07); L=math.hypot(cx-sx*.07,cy-sy*.06)
    cube('arm%d'%i,(L-.05,.03,.017),((cx+sx*.07)/2-sx*.018,(cy+sy*.06)/2-sy*.018,.022),SH,(0,0,ang),.006)
    lathe('duct%d'%i,[(.088,-.022),(.097,-.02),(.101,0),(.097,.024),(.09,.027),(.0865,.02),(.088,-.022)],28,SH,loc=(cx,cy,.03))
    lathe('ductring%d'%i,[(.0995,-.006),(.1035,-.004),(.1035,.006),(.0995,.008)],28,OR,loc=(cx,cy,.03))
    for k in range(3):
        a=k*2.0944+ang; cube('strut%d%d'%(i,k),(.082,.006,.005),(cx+.046*math.cos(a),cy+.046*math.sin(a),.014),DK,(0,0,a),.0015)
    lathe('motor%d'%i,[(0,-.014),(.017,-.014),(.019,.004),(0,.004)],14,MT,loc=(cx,cy,.022))
    # fan: separate object, animated in the page
    bm=bmesh.new()
    for k in range(5):
        a0=2*math.pi*k/5; vs=[]
        for r,w,tw in((.012,.012,.7),(.045,.024,.45),(.081,.018,.28)):
            for s in(-1,1):
                x,y,z=r,s*w*math.cos(tw),s*w*math.sin(tw)*.5
                vs.append(bm.verts.new((x*math.cos(a0)-y*math.sin(a0),x*math.sin(a0)+y*math.cos(a0),z)))
        for q in(0,2): bm.faces.new((vs[q],vs[q+1],vs[q+3],vs[q+2]))
    me=bpy.data.meshes.new('fan%d'%i); bm.to_mesh(me); f=new('fan%d'%i,me); f.location=(cx,cy,.036); finish(f,FN)
    so=f.modifiers.new('t','SOLIDIFY'); so.thickness=.002
# legs
for sx in(-1,1):
    for sy in(-1,1): cube('leg',(.009,.009,.07),(sx*.082,sy*.07,-.062),DK,(math.radians(-sy*14),math.radians(-sx*18),0),.002)
    cube('skid',(.014,.2,.01),(sx*.093,0,-.097),OR,bev=.004)
# scanner turret + pollination brush + gripper
lathe('gimbal',ell(.03,.026,6,-90,0),18,MT,loc=(0,-.03,-.052)); lathe('scanlens',[(0,-.004),(.013,-.004),(.015,0),(0,0)],16,EY,loc=(0,-.03,-.0775))
cube('wrist',(.012,.075,.012),(0,-.115,-.052),MT,(math.radians(14),0,0),.003)
lathe('brush',[(0,0),(.005,0),(.012,.02),(.009,.034),(0,.037)],12,SH,loc=(0,-.15,-.062),rot=(math.radians(100),0,0))
lathe('mast',[(0,0),(.003,0),(.0022,.075),(0,.075)],8,MT,loc=(.05,.075,.066)); lathe('mastled',ell(.0065,.0065,6),10,EY,loc=(.05,.075,.144))
# join: body per material stays one object; fans separate
dg=bpy.context.evaluated_depsgraph_get()
bodies=[o for o in col.objects if not o.name.startswith('fan')]
for o in list(col.objects):
    me=bpy.data.meshes.new_from_object(o.evaluated_get(dg)); o.modifiers.clear(); o.data=me
for o in col.objects: o.select_set(o in bodies)
bpy.context.view_layer.objects.active=bodies[0]; bpy.ops.object.join(); body=bpy.context.view_layer.objects.active; body.name='body'
bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
# bake AO to vertex colours
sc.render.engine='CYCLES'; sc.cycles.samples=96; sc.cycles.device='GPU'; sc.world=bpy.data.worlds.new('w'); sc.world.light_settings.distance=.16
for o in [body]+[o for o in col.objects if o!=body]:
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active=o
    ca=o.data.color_attributes.new('Col','BYTE_COLOR','CORNER'); o.data.color_attributes.active_color=ca
    bpy.ops.object.bake(type='AO',target='VERTEX_COLORS')
bpy.ops.object.select_all(action='SELECT')
bpy.ops.export_scene.gltf(filepath=W+'drone.glb',use_selection=True,export_format='GLB',export_vertex_color='ACTIVE',export_yup=True,export_apply=True,export_animations=False,export_texcoords=False)
# preview
cam=bpy.data.objects.new('cam',bpy.data.cameras.new('cam')); col.objects.link(cam); cam.location=(.62,-.85,.42); cam.data.lens=62
cam.rotation_euler=(Vector((0,0,0))-cam.location).to_track_quat('-Z','Y').to_euler(); sc.camera=cam
l=bpy.data.objects.new('l',bpy.data.lights.new('l','AREA')); l.data.energy=18; l.data.size=1; l.location=(-.6,-.8,1.2); l.rotation_euler=(-Vector(l.location)).to_track_quat('-Z','Y').to_euler(); col.objects.link(l)
sc.render.resolution_x=900; sc.render.resolution_y=600; sc.cycles.samples=48; sc.render.filepath=W+'drone.png'; bpy.ops.render.render(write_still=True)
