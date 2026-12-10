# Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
# SPDX-License-Identifier: MIT

# Builds an iron filings shot in Eevee. 42,000 graphite-dark filings lie on a cream sheet of paper
# that rests on a clear acrylic shelf; under it a red and silver bar magnet slides in from the
# edge, stops, turns and slides on. NumPy computes the field of the two poles as point charges,
# B = sum q r / |r|^3, and every filing turns toward the local field line with some lag, stands up
# where the field is steep, jitters while the field changes and creeps toward the poles. A frame
# handler writes positions and rotations into a vertex mesh that Geometry Nodes instances as thin
# prisms. Soft studio light, slow orbiting camera.
# Usage: blender -b -P iron-filings.py -- <out_dir> [test_frame[,test_frame...]]
import bpy, sys, math, time, os
import numpy as np
from mathutils import Vector

argv = sys.argv[sys.argv.index("--") + 1:]
OUT = os.path.abspath(argv[0])
TESTS = [int(x) for x in argv[1].split(",")] if len(argv) > 1 else []
FPS, FRAMES = 30, 240
S, N, PW, PH, SUB = 0.1, 42000, 2.97, 2.1, 2
POLE, DEPTH, MAG_L, MAG_W, MAG_H = 0.38, 0.13, 1.0, 0.22, 0.12
PAPER_Z, SHELF_W, SHELF_H, SHELF_T, FIL_W = 0.19, 3.8, 2.9, 0.03, 0.0042
B_ALIGN, B_STAND, MAX_PITCH = 1 / 0.6 ** 2, 1 / 0.22 ** 2, math.radians(70)
KEYS = [(1, -1.75, -0.8, 0.3), (20, -1.75, -0.8, 0.3), (95, -0.55, -0.25, 0.15), (115, -0.55, -0.25, 0.15),
        (185, 0.5, 0.15, 1.35), (200, 0.5, 0.15, 1.35), (232, 1.35, 0.2, -0.55), (FRAMES + 1, 1.35, 0.2, -0.55)]
rng = np.random.default_rng(4)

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


def magnet_pose(f):
    for a, b in zip(KEYS[:-1], KEYS[1:]):
        if f <= b[0]:
            s = min(max((f - a[0]) / (b[0] - a[0]), 0.0), 1.0)
            s = s * s * (3 - 2 * s)
            return a[1] + (b[1] - a[1]) * s, a[2] + (b[2] - a[2]) * s, a[3] + (b[3] - a[3]) * s
    return KEYS[-1][1:]


def field(q, pose):
    x, y, a = pose
    out = np.zeros((len(q), 3))
    for sgn in (1.0, -1.0):
        r = np.column_stack([q[:, 0] - x - sgn * POLE * math.cos(a), q[:, 1] - y - sgn * POLE * math.sin(a),
                             np.full(len(q), DEPTH)])
        out += sgn * r / (np.linalg.norm(r, axis=1) ** 3)[:, None]
    return out


def creep(p, pose, agit):
    h = 0.01
    b2 = [np.sum(field(p + d, pose) ** 2, axis=1) for d in ([h, 0], [-h, 0], [0, h], [0, -h])]
    g = np.column_stack([b2[0] - b2[1], b2[2] - b2[3]]) / (2 * h)
    gn = np.linalg.norm(g, axis=1) + 1e-9
    sp = np.clip(gn * 3e-7, 0.0, 0.0015) * (0.5 + 0.5 * agit)
    return g / gn[:, None] * sp[:, None] + rng.normal(0.0, 1.0, (len(p), 2)) * agit[:, None] * 0.0015


def step(st, pose):
    p, yaw, pitch, prev = st
    b = field(p, pose)
    bh, bm = np.hypot(b[:, 0], b[:, 1]), np.linalg.norm(b, axis=1)
    agit = np.clip(np.linalg.norm(b - prev, axis=1) / (bm + 1e-3) * 3.0, 0.0, 1.0)
    turn = (np.arctan2(b[:, 1], b[:, 0]) - yaw + math.pi / 2) % math.pi - math.pi / 2
    yaw = yaw + turn * np.clip(bh / B_ALIGN, 0.0, 1.0) * 0.22 + rng.normal(0.0, 1.0, len(p)) * agit * 0.12
    stand = np.minimum(np.arctan2(np.abs(b[:, 2]), bh) * np.clip(bm / B_STAND, 0.0, 1.0), MAX_PITCH)
    pitch = pitch + (stand - pitch) * 0.25 + rng.normal(0.0, 1.0, len(p)) * agit * 0.05
    p = p + creep(p, pose, agit)
    p[:, 0] = np.clip(p[:, 0], -PW / 2 + 0.02, PW / 2 - 0.02)
    p[:, 1] = np.clip(p[:, 1], -PH / 2 + 0.02, PH / 2 - 0.02)
    return p, yaw, np.clip(pitch, 0.0, MAX_PITCH), b


def simulate(length):
    p = np.column_stack([rng.uniform(-PW / 2, PW / 2, N), rng.uniform(-PH / 2, PH / 2, N)])
    st = (p, rng.uniform(0.0, math.pi, N), np.zeros(N), field(p, magnet_pose(1)))
    pos = np.zeros((FRAMES + 2, N, 3), dtype=np.float32)
    rot = np.zeros((FRAMES + 2, N, 3), dtype=np.float32)
    t0 = time.time()
    for f in range(0, FRAMES + 2):
        for k in range(SUB):
            st = step(st, magnet_pose(f - 1 + (k + 1) / SUB))
        p, yaw, pitch = st[0], st[1], st[2]
        lift = PAPER_Z + FIL_W * 0.5 + np.sin(pitch) * length * 0.5
        pos[f] = np.column_stack([p, lift]) * S
        rot[f] = np.column_stack([np.zeros(N), -pitch, yaw])
    print(f"Filings solve {time.time() - t0:.1f}s for {N} filings")
    return pos, rot


def link(name, data):
    ob = bpy.data.objects.new(name, data)
    sc.collection.objects.link(ob)
    return ob


def material(name, color, rough, metal=0.0, coat=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    p = next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    p.inputs["Base Color"].default_value = color
    p.inputs["Roughness"].default_value = rough
    p.inputs["Metallic"].default_value = metal
    p.inputs["Coat Weight"].default_value = coat
    return m, p


def paper_material():
    m, p = material("Paper", (0.86, 0.8, 0.66, 1), 0.85)
    p.inputs["Specular IOR Level"].default_value = 0.3
    nt = m.node_tree
    nz = nt.nodes.new("ShaderNodeTexNoise")
    nz.inputs["Scale"].default_value = 700.0
    nz.inputs["Detail"].default_value = 8.0
    bp = nt.nodes.new("ShaderNodeBump")
    bp.inputs["Strength"].default_value = 0.12
    nt.links.new(nz.outputs["Fac"], bp.inputs["Height"])
    nt.links.new(bp.outputs["Normal"], p.inputs["Normal"])
    return m


def acrylic_material():
    m = bpy.data.materials.new("Acrylic")
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.remove(next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED"))
    clear = nt.nodes.new("ShaderNodeBsdfTransparent")
    gloss = nt.nodes.new("ShaderNodeBsdfGlossy")
    gloss.inputs["Roughness"].default_value = 0.04
    lw = nt.nodes.new("ShaderNodeLayerWeight")
    lw.inputs["Blend"].default_value = 0.12
    mix = nt.nodes.new("ShaderNodeMixShader")
    nt.links.new(lw.outputs["Fresnel"], mix.inputs[0])
    nt.links.new(clear.outputs[0], mix.inputs[1])
    nt.links.new(gloss.outputs[0], mix.inputs[2])
    nt.links.new(mix.outputs[0], next(n for n in nt.nodes if n.type == "OUTPUT_MATERIAL").inputs["Surface"])
    m.surface_render_method = "BLENDED"
    if hasattr(m, "use_transparent_shadow"):
        m.use_transparent_shadow = True
    return m


def box(name, size, loc, mat, bevel):
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=Vector(loc) * S)
    ob = bpy.context.object
    ob.name = name
    ob.scale = Vector(size) * S
    bpy.ops.object.transform_apply(scale=True)
    ob.modifiers.new("Bevel", "BEVEL").width = bevel
    for poly in ob.data.polygons:
        poly.use_smooth = True
    ob.data.materials.append(mat)
    return ob


def build_stage():
    world = bpy.data.worlds.new("World")
    sc.world = world
    world.use_nodes = True
    world.node_tree.nodes["Background"].inputs["Color"].default_value = (0.32, 0.31, 0.3, 1)
    world.node_tree.nodes["Background"].inputs["Strength"].default_value = 0.25
    table, tp = material("Table", (0.16, 0.15, 0.14, 1), 0.75)
    tp.inputs["Specular IOR Level"].default_value = 0.3
    bpy.ops.mesh.primitive_plane_add(size=40.0 * S)
    bpy.context.object.data.materials.append(table)
    shelf_z = PAPER_Z - SHELF_T / 2 - 0.002
    box("Shelf", (SHELF_W, SHELF_H, SHELF_T), (0, 0, shelf_z), acrylic_material(), 0.0008)
    chrome, _ = material("Chrome", (0.9, 0.9, 0.92, 1), 0.12, 1.0)
    for i, (x, y) in enumerate([(1, 1), (1, -1), (-1, 1), (-1, -1)]):
        h = shelf_z - SHELF_T / 2
        bpy.ops.mesh.primitive_cylinder_add(vertices=32, radius=0.06 * S, depth=h * S,
                                            location=(x * (SHELF_W / 2 - 0.15) * S, y * (SHELF_H / 2 - 0.15) * S, h * S / 2))
        bpy.context.object.data.materials.append(chrome)
    bpy.ops.mesh.primitive_plane_add(size=1.0, location=(0, 0, PAPER_Z * S))
    paper = bpy.context.object
    paper.scale = (PW * S, PH * S, 1)
    paper.data.materials.append(paper_material())


def build_magnet():
    rig = link("Magnet", None)
    red, _ = material("MagnetRed", (0.55, 0.015, 0.012, 1), 0.3, 0.0, 0.7)
    silver, _ = material("MagnetSilver", (0.78, 0.78, 0.8, 1), 0.22, 1.0)
    for name, mat, cx in [("North", red, -MAG_L / 4), ("South", silver, MAG_L / 4)]:
        ob = box(name, (MAG_L / 2 - 0.004, MAG_W, MAG_H), (cx, 0, MAG_H / 2), mat, 0.0012)
        ob.parent = rig
    for f in range(1, FRAMES + 1):
        x, y, a = magnet_pose(f)
        rig.location = (x * S, y * S, 0)
        rig.rotation_euler = (0, 0, a)
        rig.keyframe_insert("location", frame=f)
        rig.keyframe_insert("rotation_euler", frame=f)


def filing_material():
    m, p = material("Iron", (0.07, 0.07, 0.075, 1), 0.4, 0.85)
    nt = m.node_tree
    info = nt.nodes.new("ShaderNodeObjectInfo")
    rr = nt.nodes.new("ShaderNodeMapRange")
    rr.inputs["To Min"].default_value, rr.inputs["To Max"].default_value = 0.28, 0.6
    nt.links.new(info.outputs["Random"], rr.inputs["Value"])
    nt.links.new(rr.outputs["Result"], p.inputs["Roughness"])
    return m


def filing_nodes():
    ng = bpy.data.node_groups.new("Filings", "GeometryNodeTree")
    ng.interface.new_socket(name="Geometry", in_out="INPUT", socket_type="NodeSocketGeometry")
    ng.interface.new_socket(name="Geometry", in_out="OUTPUT", socket_type="NodeSocketGeometry")
    nn, lk = ng.nodes, ng.links.new
    gin, gout = nn.new("NodeGroupInput"), nn.new("NodeGroupOutput")
    cyl = nn.new("GeometryNodeMeshCylinder")
    cyl.inputs["Vertices"].default_value = 6
    cyl.inputs["Radius"].default_value, cyl.inputs["Depth"].default_value = 0.5, 1.0
    lay = nn.new("GeometryNodeTransform")
    lay.inputs["Rotation"].default_value = (0.0, math.pi / 2, 0.0)
    lk(cyl.outputs["Mesh"], lay.inputs["Geometry"])
    scl = nn.new("GeometryNodeInputNamedAttribute")
    scl.data_type, scl.inputs["Name"].default_value = "FLOAT_VECTOR", "scl"
    rot = nn.new("GeometryNodeInputNamedAttribute")
    rot.data_type, rot.inputs["Name"].default_value = "FLOAT_VECTOR", "rot"
    eul = nn.new("FunctionNodeEulerToRotation")
    lk(rot.outputs["Attribute"], eul.inputs[0])
    inst = nn.new("GeometryNodeInstanceOnPoints")
    lk(gin.outputs[0], inst.inputs["Points"])
    lk(lay.outputs[0], inst.inputs["Instance"])
    lk(scl.outputs["Attribute"], inst.inputs["Scale"])
    lk(eul.outputs[0], inst.inputs["Rotation"])
    sm = nn.new("GeometryNodeSetMaterial")
    sm.inputs["Material"].default_value = filing_material()
    lk(inst.outputs[0], sm.inputs["Geometry"])
    lk(sm.outputs[0], gout.inputs[0])
    return ng


def build_filings(length):
    me = bpy.data.meshes.new("Filings")
    me.vertices.add(N)
    w = rng.uniform(0.7, 1.2, N) * FIL_W
    scl = np.column_stack([length, w, w * rng.uniform(0.6, 1.0, N)]) * S
    me.attributes.new("scl", "FLOAT_VECTOR", "POINT").data.foreach_set("vector", scl.astype(np.float32).ravel())
    me.attributes.new("rot", "FLOAT_VECTOR", "POINT")
    ob = link("Filings", me)
    ob.modifiers.new("Filings", "NODES").node_group = filing_nodes()
    return me


def make_handler(me, pos, rot):
    def place(scene, depsgraph=None):
        t = min(max(scene.frame_current + scene.frame_subframe, 0.0), FRAMES)
        f0 = int(t)
        a = t - f0
        f1 = min(f0 + 1, FRAMES + 1)
        me.vertices.foreach_set("co", (pos[f0] * (1 - a) + pos[f1] * a).ravel())
        me.attributes["rot"].data.foreach_set("vector", (rot[f0] * (1 - a) + rot[f1] * a).ravel())
        me.update()
    return place


def area(name, energy, color, loc, size):
    ld = bpy.data.lights.new(name, "AREA")
    ld.energy, ld.color, ld.size = energy, color, size
    ob = link(name, ld)
    ob.location = loc
    ob.rotation_euler = (Vector((0, 0, PAPER_Z * S)) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()


def build_lights():
    area("Key", 13.0, (1.0, 0.95, 0.88), (-0.55, -0.45, 0.75), 0.7)
    area("Fill", 3.5, (0.88, 0.92, 1.0), (0.7, -0.4, 0.4), 0.9)
    area("Rim", 9.0, (1.0, 0.97, 0.93), (0.2, 0.8, 0.45), 0.6)


def build_camera():
    cd = bpy.data.cameras.new("Cam")
    cd.lens, cd.clip_start = 40, 0.01
    cd.dof.use_dof, cd.dof.aperture_fstop = True, 5.6
    cam = link("Cam", cd)
    sc.camera = cam
    for f in range(1, FRAMES + 1):
        u = (f - 1) / (FRAMES - 1)
        az, el, dist = math.radians(-38 + 60 * u), math.radians(46 - 8 * u), 0.54 - 0.14 * u
        tgt = Vector((-0.035 + 0.06 * u, -0.025 + 0.022 * u, PAPER_Z * S))
        p = tgt + Vector((math.sin(az) * math.cos(el), -math.cos(az) * math.cos(el), math.sin(el))) * dist
        cam.location = p
        cam.rotation_euler = (tgt - p).to_track_quat("-Z", "Y").to_euler()
        cd.dof.focus_distance = dist
        cam.keyframe_insert("location", frame=f)
        cam.keyframe_insert("rotation_euler", frame=f)
        cd.keyframe_insert("dof.focus_distance", frame=f)


LENGTH = rng.uniform(0.03, 0.06, N)
build_stage()
build_magnet()
POS, ROT = simulate(LENGTH)
FILINGS = build_filings(LENGTH)
build_lights()
build_camera()
bpy.app.handlers.frame_change_pre.append(make_handler(FILINGS, POS, ROT))
if TESTS:
    for f in TESTS:
        sc.frame_set(f)
        sc.render.filepath = OUT + f"/test_{f:04d}.png"
        bpy.ops.render.render(write_still=True)
else:
    bpy.ops.render.render(animation=True)
print("RENDER COMPLETE")
