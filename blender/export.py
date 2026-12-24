"""Bakes the light into the kitchen and writes web/world/kitchen.glb. python3 blender/export.py [texture size] [samples]"""
import sys, os, subprocess, json; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from world import *
S, N = int(sys.argv[1]), int(sys.argv[2]); OUT = os.environ.get("OUT") or os.path.join(os.path.dirname(os.path.abspath(__file__)), "../web/world"); os.makedirs(OUT, exist_ok=True); s = reset(N); parts = {"room": join(room(), "room"), "near": join(oven()+[], "near"), "nora": join(nora(), "nora")}; lights()
s.render.bake.margin = 6; s.render.bake.use_clear = True; s.cycles.use_denoising = True
for name, o in parts.items():
    bpy.ops.object.select_all(action="DESELECT"); o.select_set(True); bpy.context.view_layer.objects.active = o; uv = o.data.uv_layers.new(name="bake"); o.data.uv_layers.active = uv
    bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT"); bpy.ops.uv.smart_project(angle_limit=1.15, island_margin=.0015); bpy.ops.object.mode_set(mode="OBJECT")
    im = bpy.data.images.new(name, S if name == "room" else S//2, S if name == "room" else S//2)
    for m in o.data.materials: t = m.node_tree.nodes.new("ShaderNodeTexImage"); t.image = im; m.node_tree.nodes.active = t; t.select = True
    bpy.ops.object.bake(type="COMBINED"); im.filepath_raw = f"/tmp/{name}.png"; im.file_format = "PNG"; im.save(); subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", f"/tmp/{name}.png", "-quality", "88", f"{OUT}/{name}.webp"], check=True)
    for m in o.data.materials: m.node_tree.nodes.remove(m.node_tree.nodes.active)
for o in parts.values():
    for u in [u.name for u in o.data.uv_layers if u.name != "bake"]: o.data.uv_layers.remove(o.data.uv_layers[u])
    o.data.materials.clear()
bpy.ops.object.select_all(action="DESELECT")
for o in parts.values(): o.select_set(True)
bpy.ops.export_scene.gltf(filepath=f"{OUT}/kitchen.glb", export_format="GLB", use_selection=True, export_yup=True, export_materials="NONE", export_normals=False)
H = HEAD; json.dump({"panel": PANEL, "head": list(HEAD), "shoulder": list(SHOULDER)}, open(f"{OUT}/places.json", "w")); print({k: os.path.getsize(f"{OUT}/{k}") for k in os.listdir(OUT)}, {k: len(o.data.polygons) for k, o in parts.items()})
