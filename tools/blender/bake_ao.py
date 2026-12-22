# Bakes ambient occlusion of the room and yard. Needs room.bin / mars.bin from export-geometry.mjs.
import bpy, bmesh, numpy as np, time
import os, tempfile
W = os.path.join(tempfile.gettempdir(), 'miniplant-bake').replace(os.sep, '/') + '/'
os.makedirs(W, exist_ok=True)
t0=time.time(); log=open(W+'bake.txt','w')
sc=bpy.data.scenes.new('BAKE'); bpy.context.window.scene=sc; col=sc.collection
sc.render.engine='CYCLES'; sc.cycles.device='GPU'; sc.cycles.samples=256; sc.world=bpy.data.worlds.new('wb')
def load(n):
    v=np.fromfile(W+n+'.bin',dtype=np.float32).reshape(-1,3); v=np.stack([v[:,0],-v[:,2],v[:,1]],1)
    me=bpy.data.meshes.new(n); k=len(v); me.vertices.add(k); me.vertices.foreach_set('co',v.ravel()); me.loops.add(k); me.loops.foreach_set('vertex_index',np.arange(k,dtype=np.int32))
    me.polygons.add(k//3); me.polygons.foreach_set('loop_start',np.arange(0,k,3,dtype=np.int32)); me.polygons.foreach_set('loop_total',np.full(k//3,3,dtype=np.int32)); me.update()
    o=bpy.data.objects.new(n,me); col.objects.link(o); return o
room=load('room'); mars=load('mars')
# corners in three.js space: origin(uv 0,0), +u, +v ; normal faces the viewer
def surf(name,o,u,v,res,dist):
    f=lambda p:(p[0],-p[2],p[1])
    P=[o,[a+b for a,b in zip(o,u)],[a+b+c for a,b,c in zip(o,u,v)],[a+b for a,b in zip(o,v)]]
    me=bpy.data.meshes.new(name); me.from_pydata([f(p) for p in P],[],[(0,1,2,3)]); uv=me.uv_layers.new()
    for i,c in enumerate([(0,0),(1,0),(1,1),(0,1)]): uv.data[i].uv=c
    ob=bpy.data.objects.new(name,me); col.objects.link(ob)
    img=bpy.data.images.new(name,*res); m=bpy.data.materials.new(name); m.use_nodes=True; n=m.node_tree.nodes.new('ShaderNodeTexImage'); n.image=img; m.node_tree.nodes.active=n; me.materials.append(m)
    sc.world.light_settings.distance=dist
    bpy.ops.object.select_all(action='DESELECT'); ob.select_set(True); bpy.context.view_layer.objects.active=ob
    bpy.ops.object.bake(type='AO',margin=0)
    a=np.empty(res[0]*res[1]*4,dtype=np.float32); img.pixels.foreach_get(a); np.save(W+'ao_'+name+'.npy',a.reshape(res[1],res[0],4)[::-1,:,0])
    ob.hide_render=True; log.write('%s %.1f mean %.2f\n'%(name,time.time()-t0,a[::4].mean())); log.flush()
surf('floor',[-8.32,.027,5.75],[16.96,0,0],[0,0,-10.95],(1280,832),1.7)
surf('left',[-8.313,0,5.75],[0,0,-10.95],[0,5.3,0],(1024,512),1.2)
surf('back',[-8.32,0,-5.193],[16.96,0,0],[0,5.3,0],(1024,320),1.2)
surf('ground',[-15.5,-.82,15.5],[36,0,0],[0,0,-31],(1280,1088),3.2)
log.write('done'); log.close()
