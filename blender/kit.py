"""Shapes, colours and light for By Ear's night kitchen. Everything is modelled from code."""
import bpy, math, addon_utils
from mathutils import Vector
def col(h, a=1.0):
    c = [int(h.lstrip("#")[i:i+2], 16)/255 for i in (0, 2, 4)]; return (*[x/12.92 if x <= .04045 else ((x+.055)/1.055)**2.4 for x in c], a)
def reset(samples=48):
    bpy.ops.wm.read_factory_settings(use_empty=True); addon_utils.enable("cycles"); s = bpy.context.scene; s.render.engine = "CYCLES"; s.cycles.samples = samples; s.cycles.use_denoising = True; s.cycles.max_bounces = 4; s.view_settings.view_transform = "Standard"
    w = bpy.data.worlds.new("w"); s.world = w; w.use_nodes = True; w.node_tree.nodes["Background"].inputs[0].default_value = col("#1b3557"); w.node_tree.nodes["Background"].inputs[1].default_value = .32; return s
_m = {}
def mat(h, rough=.6, glow=0, name=None):
    k = (h, rough, glow)
    if k in _m and _m[k].name in bpy.data.materials: return _m[k]
    m = bpy.data.materials.new(name or h); m.use_nodes = True; b = m.node_tree.nodes["Principled BSDF"]; b.inputs["Base Color"].default_value = col(h); b.inputs["Roughness"].default_value = rough
    if glow: b.inputs["Emission Color"].default_value = col(h); b.inputs["Emission Strength"].default_value = glow
    _m[k] = m; return m
def done(o, m, smooth=False, name=None):
    o.data.materials.clear(); o.data.materials.append(m)
    if name: o.name = name
    if smooth:
        for p in o.data.polygons: p.use_smooth = True
    return o
def bevel(o, r, n=3):
    if r: b = o.modifiers.new("b", "BEVEL"); b.width = r; b.segments = n; b.limit_method = "ANGLE"
    bpy.context.view_layer.objects.active = o; bpy.ops.object.select_all(action="DESELECT"); o.select_set(True)
    for x in list(o.modifiers): bpy.ops.object.modifier_apply(modifier=x.name)
    return o
def box(c, s, m, r=.006, rot=(0, 0, 0), name=None):
    bpy.ops.mesh.primitive_cube_add(size=1, location=c, rotation=rot); o = bpy.context.object; o.scale = s; bpy.ops.object.transform_apply(location=False, rotation=False, scale=True); bevel(o, r); return done(o, m, r > .012, name)
def cyl(c, r, h, m, r2=None, rot=(0, 0, 0), b=.004, v=40, name=None):
    bpy.ops.mesh.primitive_cone_add(vertices=v, radius1=r, radius2=r if r2 is None else r2, depth=h, location=c, rotation=rot); o = bpy.context.object; bevel(o, b); done(o, m, True, name); return o
def ball(c, s, m, rot=(0, 0, 0), name=None, seg=36):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=seg, ring_count=seg//2, location=c, rotation=rot); o = bpy.context.object; o.scale = s if hasattr(s, "__len__") else (s, s, s); bpy.ops.object.transform_apply(location=False, rotation=False, scale=True); return done(o, m, True, name)
def tube(pts, r, m, name=None, closed=False):
    c = bpy.data.curves.new("t", "CURVE"); c.dimensions = "3D"; c.bevel_depth = r; c.bevel_resolution = 5; c.use_fill_caps = True; s = c.splines.new("BEZIER"); s.bezier_points.add(len(pts)-1); s.use_cyclic_u = closed
    for p, q in zip(s.bezier_points, pts): p.co = q; p.handle_left_type = p.handle_right_type = "AUTO"
    o = bpy.data.objects.new(name or "tube", c); bpy.context.collection.objects.link(o); bpy.context.view_layer.objects.active = o; bpy.ops.object.select_all(action="DESELECT"); o.select_set(True); bpy.ops.object.convert(target="MESH"); o = bpy.context.object; return done(o, m, True, name)
def lathe(prof, c, m, name=None, v=48):
    vs, fs = [], []; n = len(prof)
    for i in range(v):
        a = 2*math.pi*i/v; vs += [(c[0]+r*math.cos(a), c[1]+r*math.sin(a), c[2]+z) for r, z in prof]
    for i in range(v):
        for j in range(n-1): k = (i+1) % v; fs.append((i*n+j, k*n+j, k*n+j+1, i*n+j+1))
    me = bpy.data.meshes.new("l"); me.from_pydata(vs, [], fs); o = bpy.data.objects.new(name or "l", me); bpy.context.collection.objects.link(o); return done(o, m, True, name)
def light(loc, to, power, size, h="#ffffff", kind="AREA"):
    d = bpy.data.lights.new("l", kind); d.energy = power; d.color = col(h)[:3]
    if kind == "AREA": d.size = size
    else: d.shadow_soft_size = size
    o = bpy.data.objects.new("l", d); o.location = loc; o.rotation_euler = (Vector(to)-Vector(loc)).to_track_quat("-Z", "Y").to_euler(); bpy.context.collection.objects.link(o); return o
def camera(loc, to, lens=40, dof=None):
    c = bpy.data.cameras.new("c"); c.lens = lens; o = bpy.data.objects.new("c", c); o.location = loc; o.rotation_euler = (Vector(to)-Vector(loc)).to_track_quat("-Z", "Y").to_euler(); bpy.context.collection.objects.link(o); bpy.context.scene.camera = o
    if dof: c.dof.use_dof = True; c.dof.focus_distance = (Vector(dof)-Vector(loc)).length; c.dof.aperture_fstop = 2.2
    return o
def join(objs, name):
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]; bpy.ops.object.join(); o = bpy.context.object; o.name = name; return o
