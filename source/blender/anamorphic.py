# Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
# SPDX-License-Identifier: MIT

# Builds an anamorphic type shot in Eevee: about a thousand beveled tiles float at random depths in
# a dark void, and only from one viewpoint do they line up into the word MOTION. Each tile is a
# mosaic cell of the word, pushed along its own ray from the key camera and scaled by its depth, so
# its projection never changes from there. The camera orbits in, locks on the key view while a
# glint sweeps the faces, then orbits on and the word falls apart. The tiles breathe along their
# rays all the time, so the cloud moves while the word stays perfectly still in the key view.
# Usage: blender -b -P anamorphic.py -- <out_dir> [test_frame[,test_frame...]]
import bpy, bmesh, sys, math, random, os
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "common"))
import fonts

argv = sys.argv[sys.argv.index("--") + 1:]
OUT = os.path.abspath(argv[0])
TESTS = [int(x) for x in argv[1].split(",")] if len(argv) > 1 else []
FPS, FRAMES = 30, 240
LOCK_IN, LOCK_OUT = 146, 194
DK, EL0, ROWS, WORD_W = 13.0, math.radians(7.0), 18, 9.0
K_MIN, K_MAX, BREATH, FLOOR = 0.4, 1.8, 0.07, -4.2
CORAL, AMBER, CREAM = (1.0, 0.1, 0.037), (1.0, 0.43, 0.015), (0.9, 0.86, 0.79)
random.seed(11)
rng = np.random.default_rng(11)

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.render.fps = FPS
sc.frame_start, sc.frame_end = 1, FRAMES
sc.render.resolution_x, sc.render.resolution_y = 1280, 720
engines = [e.identifier for e in sc.render.bl_rna.properties["engine"].enum_items]
sc.render.engine = "BLENDER_EEVEE" if "BLENDER_EEVEE" in engines else "BLENDER_EEVEE_NEXT"
ee = sc.eevee
ee.taa_render_samples = 64
for attr, val in [("use_raytracing", True), ("use_shadows", True), ("use_gtao", True)]:
    if hasattr(ee, attr):
        setattr(ee, attr, val)
if hasattr(sc.render, "use_motion_blur"):
    sc.render.use_motion_blur = True
    sc.render.motion_blur_shutter = 0.5
vts = [i.identifier for i in sc.view_settings.bl_rna.properties["view_transform"].enum_items]
sc.view_settings.view_transform = "AgX" if "AgX" in vts else "Standard"
looks = [i.identifier for i in sc.view_settings.bl_rna.properties["look"].enum_items]
if "AgX - Punchy" in looks:
    sc.view_settings.look = "AgX - Punchy"
sc.render.image_settings.file_format = "PNG"
sc.render.filepath = OUT + "/f_"


def build_world():
    world = bpy.data.worlds.new("World")
    sc.world = world
    world.use_nodes = True
    nt = world.node_tree
    tco = nt.nodes.new("ShaderNodeTexCoord")
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    nt.links.new(tco.outputs["Generated"], sep.inputs[0])
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.interpolation = "EASE"
    ramp.color_ramp.elements[0].position = 0.5
    ramp.color_ramp.elements[0].color = (0.0012, 0.0012, 0.002, 1)
    ramp.color_ramp.elements[1].position = 0.8
    ramp.color_ramp.elements[1].color = (0.008, 0.007, 0.02, 1)
    nt.links.new(sep.outputs["Z"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], nt.nodes["Background"].inputs["Color"])


def key_frame_axes():
    k = Vector((0.0, -math.cos(EL0), math.sin(EL0))) * DK
    q = (-k).to_track_quat("-Z", "Y")
    m = q.to_matrix()
    return k, q, m.col[0].copy(), m.col[1].copy(), m.col[2].copy()


def glyph_cells():
    font = fonts.blender_font("bold")
    cu = bpy.data.curves.new("Word", "FONT")
    cu.body, cu.font, cu.size = "MOTION", font, 1.0
    cu.align_x, cu.align_y = "CENTER", "CENTER"
    ob = bpy.data.objects.new("Word", cu)
    sc.collection.objects.link(ob)
    dg = bpy.context.evaluated_depsgraph_get()
    me = ob.evaluated_get(dg).to_mesh()
    verts = [v.co.copy() for v in me.vertices]
    tree = BVHTree.FromPolygons(verts, [list(p.vertices) for p in me.polygons])
    xs, ys = [v.x for v in verts], [v.y for v in verts]
    x0, x1, y0, y1 = min(xs), max(xs), min(ys), max(ys)
    cell = (y1 - y0) / ROWS
    cols = int((x1 - x0) / cell) + 1
    scale = WORD_W / (x1 - x0)
    out = []
    for j in range(ROWS + 1):
        for i in range(cols + 1):
            x, y = x0 + (i + 0.5) * cell, y0 + (j + 0.5) * cell
            hit = tree.ray_cast(Vector((x, y, 1.0)), Vector((0, 0, -1.0)), 2.0)
            if hit[0] is not None:
                out.append(((x - (x0 + x1) / 2) * scale, (y - (y0 + y1) / 2) * scale, (x - x0) / (x1 - x0)))
    bpy.data.objects.remove(ob)
    return out, cell * scale


def tile_template(cell):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    for v in bm.verts:
        v.co = Vector((v.co.x * cell * 0.84, v.co.y * cell * 0.84, v.co.z * cell * 0.55))
    bmesh.ops.bevel(bm, geom=list(bm.edges), offset=cell * 0.09, segments=3, profile=0.5, affect="EDGES")
    vb = np.array([v.co[:] for v in bm.verts], dtype=np.float64)
    fb = [[v.index for v in f.verts] for f in bm.faces]
    bm.free()
    return vb, fb


def tile_color(u):
    if random.random() < 0.07:
        return CREAM
    s = u * u * (3 - 2 * u)
    shade = random.uniform(0.82, 1.08)
    return tuple(shade * (CORAL[c] * (1 - s) + AMBER[c] * s) for c in range(3))


def tile_material():
    m = bpy.data.materials.new("Tile")
    m.use_nodes = True
    nt = m.node_tree
    p = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
    att = nt.nodes.new("ShaderNodeAttribute")
    att.attribute_name = "Col"
    nt.links.new(att.outputs["Color"], p.inputs["Base Color"])
    p.inputs["Roughness"].default_value = 0.42
    p.inputs["Coat Weight"].default_value = 0.6
    p.inputs["Coat Roughness"].default_value = 0.06
    return m


build_world()
K, KQ, AX_R, AX_U, AX_B = key_frame_axes()
cells, CELL = glyph_cells()
VB, FB = tile_template(CELL)
N, NV = len(cells), len(VB)
print(f"Tiles {N}, verts per tile {NV}")
ks = rng.uniform(0.0, 1.0, N) ** 1.15 * (K_MAX - K_MIN) + K_MIN
phase = rng.uniform(0.0, 2 * math.pi, N)
R3, U3, B3, K3 = (np.array(v[:]) for v in (AX_R, AX_U, AX_B, K))
local = VB[:, 0:1] * R3 + VB[:, 1:2] * U3 + VB[:, 2:3] * B3
centers = np.array([c[0] * R3 + c[1] * U3 for c in cells])
A = (centers[:, None, :] + local[None, :, :] - K3).reshape(-1, 3)
faces = [[i * NV + v for v in f] for i in range(N) for f in FB]
me = bpy.data.meshes.new("Tiles")
me.from_pydata((K3 + A).tolist(), [], faces)
me.update()
cols = np.repeat(np.array([tile_color(c[2]) + (1.0,) for c in cells], dtype=np.float32), NV, axis=0)
ca = me.color_attributes.new("Col", "FLOAT_COLOR", "POINT")
ca.data.foreach_set("color", cols.ravel())
me.polygons.foreach_set("use_smooth", np.ones(len(me.polygons), dtype=bool))
if hasattr(me, "set_sharp_from_angle"):
    me.set_sharp_from_angle(angle=math.radians(40))
me.materials.append(tile_material())
tiles = bpy.data.objects.new("Tiles", me)
sc.collection.objects.link(tiles)
KV = np.repeat(ks, NV)
PV = np.repeat(phase, NV)


LX, LY, LZ = (np.tile(VB[:, c], N)[:, None] for c in range(3))
CV = np.repeat(centers - K3, NV, axis=0)


def smooth(a, b, x):
    u = min(max((x - a) / (b - a), 0.0), 1.0)
    return u * u * (3 - 2 * u)


def twist_amp(f):
    return 1.25 * (1 - smooth(LOCK_IN - 56, LOCK_IN - 4, f)) + 0.9 * smooth(LOCK_OUT + 4, FRAMES, f)


def breathe(scene, depsgraph=None):
    f = scene.frame_current + scene.frame_subframe
    t = f / FPS
    kv = (KV * (1.0 + BREATH * np.sin(2 * math.pi * t / 3.2 + PV)))[:, None]
    th = (twist_amp(f) * np.sin(PV * 1.7 + 2 * math.pi * t / 2.6))[:, None]
    c, sn = np.cos(th), np.sin(th)
    co = K3 + kv * (CV + (LX * c - LZ * sn) * R3 + LY * U3 + (LX * sn + LZ * c) * B3)
    me.vertices.foreach_set("co", co.ravel().astype(np.float32))
    me.update()


lit_set = bpy.data.collections.new("LitTiles")
lit_set.objects.link(tiles)


def add_light(name, kind, energy, color, loc, size=1.0):
    ld = bpy.data.lights.new(name, kind)
    ld.energy, ld.color = energy, color
    if kind == "AREA":
        ld.size = size
    ob = bpy.data.objects.new(name, ld)
    sc.collection.objects.link(ob)
    ob.location = loc
    ob.light_linking.receiver_collection = lit_set
    ob.rotation_euler = (-Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    return ob


add_light("Key", "AREA", 3800, (1.0, 0.88, 0.76), (-10.0, -7.0, 11.0), 4.0)
add_light("Rim", "AREA", 5000, (1.0, 0.93, 0.86), (8.0, 14.0, 6.0), 7.0)
glint = add_light("Glint", "AREA", 0.0, (1.0, 0.95, 0.88), (0, 0, 0), 1.2)
glint.data.shape = "RECTANGLE"
glint.data.size, glint.data.size_y = 0.6, 6.0
for f, x, e in [(LOCK_IN - 6, -9.0, 0.0), (LOCK_IN + 4, -6.0, 2600.0), (LOCK_OUT - 12, 6.0, 2600.0), (LOCK_OUT, 9.0, 0.0)]:
    glint.location = K + AX_R * x + AX_U * 1.5 + AX_B * 2.0
    glint.rotation_euler = (-glint.location).to_track_quat("-Z", "Y").to_euler()
    glint.data.energy = e
    glint.keyframe_insert("location", frame=f)
    glint.keyframe_insert("rotation_euler", frame=f)
    glint.data.keyframe_insert("energy", frame=f)


def ease_sine(t):
    return 0.5 - 0.5 * math.cos(math.pi * t)


def cam_pose(f):
    if f <= LOCK_IN:
        t = 0.3 + 0.7 * (f - 1) / (LOCK_IN - 1)
        u = 1 - (ease_sine(t) - ease_sine(0.3)) / (1 - ease_sine(0.3))
        return math.radians(-78) * u, EL0 + math.radians(24) * u, DK + 5.0 * u
    if f <= LOCK_OUT:
        return 0.0, EL0, DK
    u = ((f - LOCK_OUT) / (FRAMES - LOCK_OUT)) ** 2
    return math.radians(52) * u, EL0 + math.radians(12) * u, DK + 2.0 * u


def build_floor():
    m = bpy.data.materials.new("Floor")
    m.use_nodes = True
    p = next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    p.inputs["Base Color"].default_value = (0.006, 0.006, 0.012, 1)
    p.inputs["Roughness"].default_value = 0.16
    bpy.ops.mesh.primitive_plane_add(size=6000, location=(0, 0, FLOOR))
    bpy.context.object.data.materials.append(m)


build_floor()
cam_d = bpy.data.cameras.new("Cam")
cam_d.lens = 35
cam_d.dof.use_dof = True
cam_d.dof.aperture_fstop = 2.0
cam = bpy.data.objects.new("Cam", cam_d)
sc.collection.objects.link(cam)
sc.camera = cam
cam.rotation_mode = "QUATERNION"
for f in range(1, FRAMES + 1):
    az, el, dist = cam_pose(f)
    p = Vector((math.sin(az) * math.cos(el), -math.cos(az) * math.cos(el), math.sin(el))) * dist
    cam.location = p
    cam.rotation_quaternion = KQ if p == K else (-p).to_track_quat("-Z", "Y")
    cam_d.dof.focus_distance = dist
    cam.keyframe_insert("location", frame=f)
    cam.keyframe_insert("rotation_quaternion", frame=f)
    cam_d.keyframe_insert("dof.focus_distance", frame=f)

bpy.app.handlers.frame_change_pre.append(breathe)
if TESTS:
    for f in TESTS:
        sc.frame_set(f)
        sc.render.filepath = OUT + f"/test_{f:04d}.png"
        bpy.ops.render.render(write_still=True)
else:
    bpy.ops.render.render(animation=True)
print("RENDER COMPLETE")
