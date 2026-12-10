# Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
# SPDX-License-Identifier: MIT

# Builds a cymatics macro shot in Eevee: 48,000 grains of sand on a dark anodized square Chladni
# plate. NumPy moves every grain in a random walk whose step follows the local plate amplitude
# |cos(n pi x) cos(m pi y) +- cos(m pi x) cos(n pi y)|, so the sand leaves the antinodes and
# collects on the nodal lines. The mode steps through four patterns; each change shakes the sand
# loose and a new figure forms. A frame handler writes the grain positions into a vertex mesh that
# Geometry Nodes instances as tiny stones. Warm raking light, macro lens, slow push-in.
# Usage: blender -b -P cymatics.py -- <out_dir> [test_frame[,test_frame...]]
import bpy, sys, math, time, os
import numpy as np
from mathutils import Vector

argv = sys.argv[sys.argv.index("--") + 1:]
OUT = os.path.abspath(argv[0])
TESTS = [int(x) for x in argv[1].split(",")] if len(argv) > 1 else []
FPS, FRAMES = 30, 240
HALF, THICK, GRAINS, GRAIN_R, BOLT_R = 0.15, 0.004, 48000, 0.00062, 0.075
MODES = [(1, 2, -1.0), (1, 4, 1.0), (3, 4, 1.0), (3, 5, 1.0)]
SEG, SUB, STEP, CREEP, BURST, BURST_F, HOP = 60, 16, 0.03, 0.0004, 0.011, 7, 0.0022
rng = np.random.default_rng(7)

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.render.fps = FPS
sc.frame_start, sc.frame_end = 1, FRAMES
sc.render.resolution_x, sc.render.resolution_y = 1280, 720
engines = [e.identifier for e in sc.render.bl_rna.properties["engine"].enum_items]
sc.render.engine = "BLENDER_EEVEE" if "BLENDER_EEVEE" in engines else "BLENDER_EEVEE_NEXT"
ee = sc.eevee
ee.taa_render_samples = 96
for attr, val in [("use_raytracing", True), ("use_shadows", True), ("use_gtao", True)]:
    if hasattr(ee, attr):
        setattr(ee, attr, val)
if hasattr(ee, "ray_tracing_options"):
    ee.ray_tracing_options.resolution_scale = "1"
sc.render.use_motion_blur = True
sc.render.motion_blur_shutter = 0.5
vts = [i.identifier for i in sc.view_settings.bl_rna.properties["view_transform"].enum_items]
sc.view_settings.view_transform = "AgX" if "AgX" in vts else "Standard"
looks = [i.identifier for i in sc.view_settings.bl_rna.properties["look"].enum_items]
if "AgX - Medium High Contrast" in looks:
    sc.view_settings.look = "AgX - Medium High Contrast"
sc.render.image_settings.file_format = "PNG"
sc.render.filepath = OUT + "/f_"


def amplitude(p, mode):
    n, m, s = mode
    x, y = p[:, 0] * math.pi, p[:, 1] * math.pi
    return np.abs(np.cos(n * x) * np.cos(m * y) + s * np.cos(m * x) * np.cos(n * y)) * 0.5


def keep_on_plate(p):
    p = np.where(p < -1.0, -2.0 - p, p)
    p = np.where(p > 1.0, 2.0 - p, p)
    r = np.hypot(p[:, 0], p[:, 1])
    inside = r < BOLT_R
    p[inside] *= (BOLT_R / np.maximum(r[inside], 1e-6))[:, None]
    return p


def burst(f):
    k = (f - 1) % SEG
    return 1.0 - k / BURST_F if f > SEG and k < BURST_F else 0.0


def simulate():
    p = keep_on_plate(rng.uniform(-1.0, 1.0, (GRAINS, 2)))
    pos = np.zeros((FRAMES + 2, GRAINS, 2), dtype=np.float32)
    amp = np.zeros((FRAMES + 2, GRAINS), dtype=np.float32)
    pos[0] = p
    t0 = time.time()
    for f in range(1, FRAMES + 2):
        mode = MODES[min((f - 1) // SEG, len(MODES) - 1)]
        b = burst(f)
        for _ in range(SUB):
            a = amplitude(p, mode)
            step = STEP * a + CREEP + BURST * b
            p = keep_on_plate(p + rng.normal(0.0, 1.0, (GRAINS, 2)) * step[:, None])
        pos[f], amp[f] = p, amplitude(p, mode) + 0.6 * b
    print(f"Sand walk {time.time() - t0:.1f}s for {GRAINS} grains")
    return pos, amp


def build_world():
    world = bpy.data.worlds.new("World")
    sc.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes["Background"]
    bg.inputs["Color"].default_value = (0.004, 0.0045, 0.006, 1)
    bg.inputs["Strength"].default_value = 1.0


def material(name, color, rough, metal=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    p = next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    p.inputs["Base Color"].default_value = color
    p.inputs["Roughness"].default_value = rough
    p.inputs["Metallic"].default_value = metal
    return m, p


def plate_material():
    m, p = material("Anodized", (0.035, 0.04, 0.052, 1), 0.34, 1.0)
    nt = m.node_tree
    nz = nt.nodes.new("ShaderNodeTexNoise")
    nz.inputs["Scale"].default_value = 900.0
    nz.inputs["Detail"].default_value = 4.0
    rr = nt.nodes.new("ShaderNodeMapRange")
    rr.inputs["To Min"].default_value, rr.inputs["To Max"].default_value = 0.26, 0.42
    nt.links.new(nz.outputs["Fac"], rr.inputs["Value"])
    nt.links.new(rr.outputs["Result"], p.inputs["Roughness"])
    return m


def link(name, data):
    ob = bpy.data.objects.new(name, data)
    sc.collection.objects.link(ob)
    return ob


def build_plate():
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0, 0, -THICK / 2))
    plate = bpy.context.object
    plate.scale = (2 * HALF, 2 * HALF, THICK)
    bpy.ops.object.transform_apply(scale=True)
    bev = plate.modifiers.new("Bevel", "BEVEL")
    bev.width, bev.segments = 0.0012, 4
    plate.data.materials.append(plate_material())
    bolt_m, _ = material("Bolt", (0.6, 0.6, 0.62, 1), 0.22, 1.0)
    bpy.ops.mesh.primitive_cylinder_add(vertices=6, radius=0.009, depth=0.004, location=(0, 0, 0.002))
    bolt = bpy.context.object
    bolt.modifiers.new("Bevel", "BEVEL").width = 0.0006
    bolt.data.materials.append(bolt_m)
    post_m, _ = material("Post", (0.02, 0.02, 0.022, 1), 0.5, 0.0)
    bpy.ops.mesh.primitive_cylinder_add(vertices=64, radius=0.012, depth=0.09, location=(0, 0, -0.049))
    bpy.context.object.data.materials.append(post_m)
    bpy.ops.mesh.primitive_cylinder_add(vertices=96, radius=0.06, depth=0.05, location=(0, 0, -0.12))
    bpy.context.object.data.materials.append(post_m)
    floor_m, floor_p = material("Floor", (0.012, 0.011, 0.012, 1), 0.7, 0.0)
    floor_p.inputs["Specular IOR Level"].default_value = 0.0
    bpy.ops.mesh.primitive_plane_add(size=8.0, location=(0, 0, -0.145))
    bpy.context.object.data.materials.append(floor_m)


def sand_material():
    m, p = material("Sand", (0.78, 0.69, 0.54, 1), 0.62)
    nt = m.node_tree
    info = nt.nodes.new("ShaderNodeObjectInfo")
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].color = (0.5, 0.42, 0.31, 1)
    ramp.color_ramp.elements[1].color = (0.93, 0.86, 0.72, 1)
    nt.links.new(info.outputs["Random"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], p.inputs["Base Color"])
    return m


def grain_nodes(mat):
    ng = bpy.data.node_groups.new("Grains", "GeometryNodeTree")
    ng.interface.new_socket(name="Geometry", in_out="INPUT", socket_type="NodeSocketGeometry")
    ng.interface.new_socket(name="Geometry", in_out="OUTPUT", socket_type="NodeSocketGeometry")
    nn, lk = ng.nodes, ng.links.new
    gin, gout = nn.new("NodeGroupInput"), nn.new("NodeGroupOutput")
    ico = nn.new("GeometryNodeMeshIcoSphere")
    ico.inputs["Radius"].default_value, ico.inputs["Subdivisions"].default_value = 1.0, 2
    flat = nn.new("GeometryNodeTransform")
    flat.inputs["Scale"].default_value = (1.0, 0.8, 0.62)
    lk(ico.outputs["Mesh"], flat.inputs["Geometry"])
    size = nn.new("GeometryNodeInputNamedAttribute")
    size.data_type, size.inputs["Name"].default_value = "FLOAT", "size"
    rot = nn.new("GeometryNodeInputNamedAttribute")
    rot.data_type, rot.inputs["Name"].default_value = "FLOAT_VECTOR", "rot"
    eul = nn.new("FunctionNodeEulerToRotation")
    lk(rot.outputs["Attribute"], eul.inputs[0])
    inst = nn.new("GeometryNodeInstanceOnPoints")
    lk(gin.outputs[0], inst.inputs["Points"])
    lk(flat.outputs[0], inst.inputs["Instance"])
    lk(size.outputs["Attribute"], inst.inputs["Scale"])
    lk(eul.outputs[0], inst.inputs["Rotation"])
    sm = nn.new("GeometryNodeSetMaterial")
    sm.inputs["Material"].default_value = mat
    lk(inst.outputs[0], sm.inputs["Geometry"])
    lk(sm.outputs[0], gout.inputs[0])
    return ng


def build_grains():
    me = bpy.data.meshes.new("Sand")
    me.vertices.add(GRAINS)
    size = rng.uniform(0.7, 1.3, GRAINS).astype(np.float32) * GRAIN_R
    me.attributes.new("size", "FLOAT", "POINT").data.foreach_set("value", size)
    rot = rng.uniform(0.0, 2 * math.pi, (GRAINS, 3)).astype(np.float32)
    me.attributes.new("rot", "FLOAT_VECTOR", "POINT").data.foreach_set("vector", rot.ravel())
    ob = link("Sand", me)
    ob.modifiers.new("Grains", "NODES").node_group = grain_nodes(sand_material())
    return me, size


def area(name, energy, color, loc, size, spread=180.0, aim=(0, 0, 0)):
    ld = bpy.data.lights.new(name, "AREA")
    ld.energy, ld.color, ld.size, ld.spread = energy, color, size, math.radians(spread)
    ob = link(name, ld)
    ob.location = loc
    ob.rotation_euler = (Vector(aim) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    return ob


def build_lights():
    area("Rake", 60.0, (1.0, 0.72, 0.45), (-0.9, 0.35, 0.16), 0.25)
    area("Rim", 25.0, (0.62, 0.75, 1.0), (0.7, 0.8, 0.22), 0.4, 50.0)
    area("Top", 1.2, (1.0, 0.92, 0.85), (0.0, -0.2, 0.9), 0.8)


def build_camera():
    cd = bpy.data.cameras.new("Cam")
    cd.lens, cd.clip_start = 60, 0.01
    cd.dof.use_dof, cd.dof.aperture_fstop = True, 2.2
    cam = link("Cam", cd)
    sc.camera = cam
    for f in range(1, FRAMES + 1):
        u = (f - 1) / (FRAMES - 1)
        u = 0.5 - 0.5 * math.cos(math.pi * u)
        az, el, dist = math.radians(-22 + 14 * u), math.radians(36 - 6 * u), 0.74 - 0.31 * u
        tgt = Vector((0.0, 0.006 * u, 0.0))
        p = tgt + Vector((math.sin(az) * math.cos(el), -math.cos(az) * math.cos(el), math.sin(el))) * dist
        cam.location = p
        cam.rotation_euler = (tgt - p).to_track_quat("-Z", "Y").to_euler()
        cd.dof.focus_distance = dist
        cam.keyframe_insert("location", frame=f)
        cam.keyframe_insert("rotation_euler", frame=f)
        cd.keyframe_insert("dof.focus_distance", frame=f)


def make_handler(me, pos, amp, size):
    hop_seed = rng.uniform(0.0, 1.0, (FRAMES + 2, GRAINS)).astype(np.float32)
    lift = size * 0.62

    def place(scene, depsgraph=None):
        t = min(max(scene.frame_current + scene.frame_subframe, 0.0), FRAMES)
        f0 = int(t)
        a = t - f0
        f1 = min(f0 + 1, FRAMES + 1)
        xy = (pos[f0] * (1 - a) + pos[f1] * a) * HALF
        hop = (amp[f0] * hop_seed[f0] * (1 - a) + amp[f1] * hop_seed[f1] * a) * HOP
        co = np.column_stack([xy, lift + hop]).astype(np.float32)
        me.vertices.foreach_set("co", co.ravel())
        me.update()
    return place


build_world()
build_plate()
POS, AMP = simulate()
SAND, SIZES = build_grains()
build_lights()
build_camera()
bpy.app.handlers.frame_change_pre.append(make_handler(SAND, POS, AMP, SIZES))
if TESTS:
    for f in TESTS:
        sc.frame_set(f)
        sc.render.filepath = OUT + f"/test_{f:04d}.png"
        bpy.ops.render.render(write_still=True)
else:
    bpy.ops.render.render(animation=True)
print("RENDER COMPLETE")
