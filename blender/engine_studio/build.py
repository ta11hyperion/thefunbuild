"""Phase I reference builder. Inputs are data, never executable code. Z up, meters.
One named root per semantic object; export glTF extras for selection.
"""
import bpy, sys, json, math, random
from mathutils import Vector
from pathlib import Path

source, output = sys.argv[sys.argv.index('--')+1:]
spec=json.loads(Path(source).read_text())
bpy.ops.object.select_all(action='SELECT'); bpy.ops.object.delete(use_global=False)
mat_colors={'cedar':(.39,.21,.10),'plaster':(.83,.80,.73),'graphite':(.055,.075,.07),'oak':(.53,.35,.18),'stone':(.42,.39,.34),'grass':(.23,.33,.13),'water':(.08,.24,.25),'leaf':(.13,.28,.09),'glass':(.24,.48,.53),'bark':(.22,.105,.044)}
def material(id):
    m=bpy.data.materials.get(id)
    if m:return m
    m=bpy.data.materials.new(id);m.use_nodes=True
    b=m.node_tree.nodes.get('Principled BSDF');b.inputs['Base Color'].default_value=(*mat_colors[id],1);b.inputs['Roughness'].default_value=.23 if id in ('water','glass') else .65
    if id=='graphite':b.inputs['Metallic'].default_value=.35
    if id=='glass':
        b.inputs['Alpha'].default_value=.42
        # alpha blend is accessible across Blender versions through the material's surface settings.
        if hasattr(m,'surface_render_method'):m.surface_render_method='DITHERED'
        elif hasattr(m,'blend_method'):m.blend_method='BLEND'
    m.diffuse_color=(*mat_colors[id],.42 if id=='glass' else 1)
    return m

def root(o):
    r=bpy.data.objects.new(o['id'],None);bpy.context.collection.objects.link(r);r.location=o['position'];r.rotation_euler.z=math.radians(o.get('rotation',0));r['tfb_id']=o['id'];r['tfb_domain']=spec['domain'];r['tfb_floor']=o.get('floor',0);r['tfb_kind']=o['kind'];r['tfb_host']=o.get('hostId','');return r

def add_mesh(name,parent,color,verts,faces):
    mesh=bpy.data.meshes.new(name);mesh.from_pydata(verts,[],faces);mesh.update()
    obj=bpy.data.objects.new(name,mesh);bpy.context.collection.objects.link(obj);obj.parent=parent;obj.data.materials.append(material(color));return obj

def box(parent,name,loc,size,color,bevel=.008):
    if min(size)<.0001:return
    bpy.ops.mesh.primitive_cube_add(size=1);ob=bpy.context.object;ob.name=name;ob.parent=parent;ob.location=loc;ob.dimensions=size
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True);ob.data.materials.append(material(color))
    if bevel:
        b=ob.modifiers.new('Soft edges','BEVEL');b.width=min(bevel,min(size)*.15);b.segments=2
        ob.modifiers.new('Weighted normals','WEIGHTED_NORMAL')
    return ob

def ellipse(parent,name,loc,scale,color,segments=40):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=segments,ring_count=12);ob=bpy.context.object;ob.name=name;ob.parent=parent;ob.location=loc;ob.scale=scale;ob.data.materials.append(material(color))
    for p in ob.data.polygons:p.use_smooth=True
    return ob

def wall(o,r):
    w,d,h=o['size'];cuts=[];side=-1 if o.get('exteriorSide')=='negative' else 1
    a=math.radians(o.get('rotation',0));c,s=math.cos(a),math.sin(a)
    for opening in spec['objects']:
        if opening.get('hostId')!=o['id']:continue
        delta=Vector(opening['position'])-Vector(o['position']);x=c*delta.x+s*delta.y;depth=-s*delta.x+c*delta.y;z=delta.z
        ow,_,oh=opening['size']
        if abs(depth)>.03 or abs(((opening.get('rotation',0)-o.get('rotation',0)+180)%360)-180)>.01:raise ValueError('Opening must align with its wall')
        if x-ow/2 < -w/2-.001 or x+ow/2 > w/2+.001 or z-oh/2 < -h/2-.001 or z+oh/2 > h/2+.001:raise ValueError('Opening exceeds host wall')
        cl=(max(-w/2,x-ow/2),min(w/2,x+ow/2),max(-h/2,z-oh/2),min(h/2,z+oh/2))
        if any(max(cl[0],p[0])<min(cl[1],p[1])-.001 and max(cl[2],p[2])<min(cl[3],p[3])-.001 for p in cuts):raise ValueError('Openings overlap')
        cuts.append(cl)
    xs=sorted(set([-w/2,w/2]+[q for p in cuts for q in p[:2]]));zs=sorted(set([-h/2,h/2]+[q for p in cuts for q in p[2:]]))
    for i,(x0,x1) in enumerate(zip(xs,xs[1:])):
      for j,(z0,z1) in enumerate(zip(zs,zs[1:])):
        x,z=(x0+x1)/2,(z0+z1)/2
        if not any(x0>=l-.00001 and x1<=rr+.00001 and z0>=b-.00001 and z1<=t+.00001 for l,rr,b,t in cuts):
            box(r,f'{o["id"]}.wall.{i}.{j}',(x,0,z),(x1-x0,d,z1-z0),o['materialId'],0)
            if o['materialId']=='cedar':
                # Real board spacing, a tiny shadow groove rather than random noisy texture.
                n=max(1,round((x1-x0)/.17))
                for k in range(n):
                    step=(x1-x0)/n
                    box(r,'cedar-board',(x0+(k+.5)*step,side*(d/2+.011),z),(max(.003,step-.009),.025,z1-z0), 'cedar',.003)
            box(r,'interior-finish',(x,-side*(d/2+.005),z),(x1-x0,.01,z1-z0),'plaster',0)

def opening(o,r):
    w,d,h=o['size'];t=.065
    if min(w,h)<.25:raise ValueError('Opening too small for frame')
    for x in (-w/2+t/2,w/2-t/2):box(r,'jamb',(x,0,0),(t,d,h),'graphite',.004)
    for z in (-h/2+t/2,h/2-t/2):box(r,'head-sill',(0,0,z),(w-2*t,d,t),'graphite',.004)
    panels=3 if o['componentId'].endswith('mullion') else 1
    if o['kind']=='door':panels=1;box(r,'handle',(w/2-.19,-d/2-.04,0),(.17,.06,.024),'graphite')
    pw=(w-2*t)/panels
    for i in range(panels):
        x=-w/2+t+(i+.5)*pw
        box(r,'recessed-glazing',(x,0,0),(max(.02,pw-.032),.025,h-2*t),'glass',.001)
        if i:box(r,'mullion',(x-pw/2,0,0),(.045,d*.75,h-2*t),'graphite',.003)
    if o['kind']=='window':box(r,'projecting-sill',(0,-d/2-.035,-h/2+.015),(w+.08,.09,.035),'graphite',.003)

def build(o):
    r=root(o);w,d,h=o['size'];kind=o['kind'];m=o['materialId']
    if kind=='wall':wall(o,r)
    elif kind in ('window','door'):opening(o,r)
    elif kind=='roof':
        # Level soffit and shallow sloping top. Reference quality, not structural roof calculation.
        verts=[(-w/2,-d/2,-h/2),(w/2,-d/2,-h/2),(w/2,d/2,-h/2),(-w/2,d/2,-h/2),(-w/2,-d/2,h/2),(w/2,-d/2,h/2),(w/2,d/2,h/2+.45),(-w/2,d/2,h/2+.45)]
        add_mesh('roof-panel',r,m,verts,[(0,3,2,1),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7),(4,5,6,7)])
        box(r,'soffit',(0,0,-h/2-.02),(w,d,.04),'cedar',.003)
    elif kind=='pond':
        ellipse(r,'water',(0,0,0),(w/2,d/2,h/4),'water')
        for i in range(15):
            a=i*math.tau/15;ellipse(r,'shore-stone',(math.cos(a)*w*.49,math.sin(a)*d*.49,.05),(.18,.14,.12),'stone',12)
    elif kind=='tree':
        box(r,'trunk',(0,0,-h*.19),(.17,.17,h*.62),'bark',.05)
        rng=random.Random(o['id'])
        for i in range(9):
            ellipse(r,'foliage',(rng.uniform(-w*.23,w*.23),rng.uniform(-d*.23,d*.23),rng.uniform(-h*.03,h*.28)),(w*.32,d*.32,h*.22),'leaf',16)
    elif kind=='path':
        n=max(1,round(d/.45))
        for i in range(n):box(r,'stone paver',(0,-d/2+(i+.5)*d/n,0),(w-.04,d/n-.035,h),m,.025)
    elif kind=='mesh':
        # Catalog assets must be normalized to meters with their geometric center at origin.
        # Do not scale or procedurally fabricate furniture.
        before=set(bpy.data.objects)
        bpy.ops.import_scene.gltf(filepath=o['meshFile'])
        imported=set(bpy.data.objects)-before
        for ob in imported:
            if ob.parent not in imported:
                local=ob.matrix_world.copy()
                ob.parent=r;ob.matrix_parent_inverse.identity();ob.matrix_basis=local
        if not any(ob.type=='MESH' for ob in imported):raise ValueError('Catalog has no mesh')

    else:box(r,kind,(0,0,0),(w,d,h),m)
for o in spec['objects']:build(o)
bpy.ops.export_scene.gltf(filepath=output,export_format='GLB',export_extras=True,export_yup=True)
