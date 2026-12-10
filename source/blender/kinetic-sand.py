# Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
# SPDX-License-Identifier: MIT

# Builds a kinetic sand shot in Eevee. A 9 cm block of five colored sand layers stands on a pale
# board; a steel bench scraper presses down through it four times, two cuts along each axis, and
# every cut pushes the outer part 1.5 mm away so the groove opens as the blade passes. Then the
# eight outer pieces topple outward in a pinwheel, land on their cut faces with a soft squash and
# slump, and the camera rises to a top view of the striped pinwheel around the standing center.
# The stripes and the grain bump read a rest-position attribute, so they stay put on the sand.
# Usage: blender -b -P kinetic-sand.py -- <out_dir> [test_frame[,test_frame...]]
import bpy, sys, math, os
from mathutils import Vector

argv = sys.argv[sys.argv.index("--") + 1:]
OUT = os.path.abspath(argv[0])
TESTS = [int(x) for x in argv[1].split(",")] if len(argv) > 1 else []
FPS, FRAMES = 30, 240
A, H, GAP, LIFT = 0.015, 0.05, 0.0015, 0.024
CUT0, CUT_LEN, PRESS, FALL0, FALL_STEP, FALL_LEN = 12, 34, 20, 150, 4, 16
LAYERS = ["#7a5cff", "#2bc4e6", "#f4efe6", "#ffb020", "#ff5a36"]
CUTS = [(0, 1), (0, -1), (1, 1), (1, -1)]
ORDER = [(1, 0), (1, 1), (0, 1), (-1, 1), (-1, 0), (-1, -1), (0, -1), (1, -1)]
FALL_DIR = {(1, 0): 0, (1, 1): 0, (0, 1): 1, (-1, 1): 1, (-1, 0): 2, (-1, -1): 2, (0, -1): 3, (1, -1): 3}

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


def srgb(h):
    c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return tuple(x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c) + (1.0,)


def smooth(u):
    u = min(max(u, 0.0), 1.0)
    return u * u * u * (u * (6 * u - 15) + 10)


def link(name, data):
    ob = bpy.data.objects.new(name, data)
    sc.collection.objects.link(ob)
    return ob


def sand_material():
    m = bpy.data.materials.new("KineticSand")
    m.use_nodes = True
    nt = m.node_tree
    p = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
    p.inputs["Roughness"].default_value = 0.88
    p.inputs["Sheen Weight"].default_value = 0.35
    p.inputs["Sheen Roughness"].default_value = 0.6
    rest = nt.nodes.new("ShaderNodeAttribute")
    rest.attribute_name = "rest"
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    nt.links.new(rest.outputs["Vector"], sep.inputs[0])
    wave = nt.nodes.new("ShaderNodeTexNoise")
    wave.inputs["Scale"].default_value = 30.0
    nt.links.new(rest.outputs["Vector"], wave.inputs["Vector"])
    wob = nt.nodes.new("ShaderNodeMath")
    wob.operation = "MULTIPLY_ADD"
    wob.inputs[1].default_value, wob.inputs[2].default_value = 0.0024 / H, -0.0012 / H
    nt.links.new(wave.outputs["Fac"], wob.inputs[0])
    zn = nt.nodes.new("ShaderNodeMath")
    zn.operation = "MULTIPLY_ADD"
    zn.inputs[1].default_value = 1.0 / H
    nt.links.new(sep.outputs["Z"], zn.inputs[0])
    nt.links.new(wob.outputs[0], zn.inputs[2])
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.interpolation = "CONSTANT"
    ramp.color_ramp.elements[0].color = srgb(LAYERS[0])
    ramp.color_ramp.elements[1].position, ramp.color_ramp.elements[1].color = 0.8, srgb(LAYERS[4])
    for i in (1, 2, 3):
        ramp.color_ramp.elements.new(i / 5).color = srgb(LAYERS[i])
    nt.links.new(zn.outputs[0], ramp.inputs["Fac"])
    grain = nt.nodes.new("ShaderNodeTexNoise")
    grain.inputs["Scale"].default_value = 2200.0
    grain.inputs["Detail"].default_value = 2.0
    nt.links.new(rest.outputs["Vector"], grain.inputs["Vector"])
    lump = nt.nodes.new("ShaderNodeTexNoise")
    lump.inputs["Scale"].default_value = 160.0
    lump.inputs["Detail"].default_value = 4.0
    nt.links.new(rest.outputs["Vector"], lump.inputs["Vector"])
    tone = nt.nodes.new("ShaderNodeMapRange")
    tone.inputs["To Min"].default_value, tone.inputs["To Max"].default_value = 0.72, 1.12
    nt.links.new(grain.outputs["Fac"], tone.inputs["Value"])
    shade = nt.nodes.new("ShaderNodeMix")
    shade.data_type, shade.blend_type = "RGBA", "MULTIPLY"
    shade.inputs["Factor"].default_value = 1.0
    nt.links.new(ramp.outputs["Color"], shade.inputs["A"])
    nt.links.new(tone.outputs["Result"], shade.inputs["B"])
    nt.links.new(shade.outputs["Result"], p.inputs["Base Color"])
    fine = nt.nodes.new("ShaderNodeBump")
    fine.inputs["Strength"].default_value = 0.8
    fine.inputs["Distance"].default_value = 0.0003
    nt.links.new(grain.outputs["Fac"], fine.inputs["Height"])
    coarse = nt.nodes.new("ShaderNodeBump")
    coarse.inputs["Strength"].default_value = 0.25
    coarse.inputs["Distance"].default_value = 0.001
    nt.links.new(lump.outputs["Fac"], coarse.inputs["Height"])
    nt.links.new(fine.outputs["Normal"], coarse.inputs["Normal"])
    nt.links.new(coarse.outputs["Normal"], p.inputs["Normal"])
    return m


def piece_mesh(i, j, pivot, psi):
    x0, x1 = (2 * i - 1) * A, (2 * i + 1) * A
    y0, y1 = (2 * j - 1) * A, (2 * j + 1) * A
    corners = [(x, y, z) for z in (0.0, H) for y in (y0, y1) for x in (x0, x1)]
    c, s = math.cos(-psi), math.sin(-psi)
    local = [((x - pivot[0]) * c - (y - pivot[1]) * s, (x - pivot[0]) * s + (y - pivot[1]) * c, z) for x, y, z in corners]
    faces = [(0, 2, 3, 1), (4, 5, 7, 6), (0, 1, 5, 4), (2, 6, 7, 3), (0, 4, 6, 2), (1, 3, 7, 5)]
    me = bpy.data.meshes.new(f"Sand_{i}_{j}")
    me.from_pydata(local, [], faces)
    me.attributes.new("rest", "FLOAT_VECTOR", "POINT").data.foreach_set("vector", [v for p in corners for v in p])
    return me


def cut_shift(i, j, f):
    off = Vector((0.0, 0.0, 0.0))
    for k, (axis, side) in enumerate(CUTS):
        own = i if axis == 0 else j
        if own == side:
            u = smooth((f - CUT0 - k * CUT_LEN) / PRESS)
            off[axis] += side * GAP * u
    return off


def fall_angle(order, f):
    u = (f - FALL0 - order * FALL_STEP) / FALL_LEN
    if u <= 0.0:
        return 0.0, 0.0
    if u < 1.0:
        return math.pi / 2 * u * u, 0.0
    tau = (u - 1.0) * FALL_LEN
    return math.pi / 2, 0.05 + 0.11 * math.exp(-tau / 4.0) * math.cos(tau * 0.55)


def build_pieces(mat):
    for i in (-1, 0, 1):
        for j in (-1, 0, 1):
            if (i, j) == (0, 0):
                ob = link("Sand_center", piece_mesh(0, 0, (0.0, 0.0), 0.0))
                ob.data.materials.append(mat)
                continue
            d = FALL_DIR[(i, j)]
            psi = d * math.pi / 2
            u = Vector((math.cos(psi), math.sin(psi), 0.0))
            v = Vector((-u.y, u.x, 0.0))
            centre = Vector((2 * i * A, 2 * j * A, 0.0))
            pivot = v * centre.dot(v) + u * 3 * A
            ob = link(f"Sand_{i}_{j}", piece_mesh(i, j, pivot, psi))
            ob.data.materials.append(mat)
            order = ORDER.index((i, j))
            for f in range(1, FRAMES + 1):
                th, sq = fall_angle(order, f)
                ob.location = pivot + cut_shift(i, j, f)
                ob.rotation_euler = (0.0, th, psi)
                ob.scale = (1.0 - sq, 1.0 + 0.3 * sq, 1.0 + 0.5 * sq)
                ob.keyframe_insert("location", frame=f)
                ob.keyframe_insert("rotation_euler", frame=f)
                ob.keyframe_insert("scale", frame=f)


def material(name, color, rough, metal=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    p = next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    p.inputs["Base Color"].default_value = color
    p.inputs["Roughness"].default_value = rough
    p.inputs["Metallic"].default_value = metal
    return m, p


def build_scraper():
    rig = link("Scraper", None)
    steel, sp = material("Steel", (0.82, 0.82, 0.84, 1), 0.2, 1.0)
    sp.inputs["Anisotropic"].default_value = 0.6
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0, 0, 0.0375))
    blade = bpy.context.object
    blade.scale = (0.0012, 0.15, 0.075)
    bpy.ops.object.transform_apply(scale=True)
    blade.modifiers.new("Bevel", "BEVEL").width = 0.0004
    blade.data.materials.append(steel)
    blade.parent = rig
    wood, _ = material("Handle", (0.045, 0.03, 0.022, 1), 0.45)
    bpy.ops.mesh.primitive_cylinder_add(vertices=48, radius=0.012, depth=0.152, location=(0, 0, 0.083),
                                        rotation=(math.pi / 2, 0, 0))
    handle = bpy.context.object
    handle.modifiers.new("Bevel", "BEVEL").width = 0.004
    handle.data.materials.append(wood)
    for poly in handle.data.polygons:
        poly.use_smooth = True
    handle.parent = rig
    return rig


def scraper_pose(f):
    k = min(max(int((f - CUT0) // CUT_LEN), 0), len(CUTS) - 1)
    t = f - CUT0 - k * CUT_LEN
    axis, side = CUTS[k]
    pos = [0.0, 0.0]
    pos[axis] = side * A
    z = H + LIFT - (H + LIFT) * smooth(t / PRESS) if t < PRESS + 2 else (H + LIFT) * smooth((t - PRESS - 2) / 8)
    if t < 0:
        z = H + LIFT
    if k == len(CUTS) - 1 and t >= PRESS + 2:
        z = (H + LIFT) * smooth((t - PRESS - 2) / 8) + 0.3 * smooth((t - PRESS - 6) / 18)
    nxt = CUTS[min(k + 1, len(CUTS) - 1)]
    w = smooth((t - PRESS - 7) / 7) if k < len(CUTS) - 1 else 0.0
    npos = [0.0, 0.0]
    npos[nxt[0]] = nxt[1] * A
    x = pos[0] + (npos[0] - pos[0]) * w
    y = pos[1] + (npos[1] - pos[1]) * w
    rot = (axis + (nxt[0] - axis) * w) * math.pi / 2
    return (x, y, max(z, 0.0)), rot


def animate_scraper(rig):
    for f in range(1, FRAMES + 1):
        loc, rot = scraper_pose(f)
        rig.location = loc
        rig.rotation_euler = (0.0, 0.0, rot)
        rig.keyframe_insert("location", frame=f)
        rig.keyframe_insert("rotation_euler", frame=f)


def build_stage():
    world = bpy.data.worlds.new("World")
    sc.world = world
    world.use_nodes = True
    world.node_tree.nodes["Background"].inputs["Color"].default_value = (0.55, 0.52, 0.5, 1)
    world.node_tree.nodes["Background"].inputs["Strength"].default_value = 0.12
    prof = [(-2.0, 0.0), (0.35, 0.0)]
    for i in range(1, 17):
        a = i / 16 * math.pi / 2
        prof.append((0.35 + 0.4 * math.sin(a), 0.4 - 0.4 * math.cos(a)))
    prof.append((0.75, 2.0))
    me = bpy.data.meshes.new("Cyc")
    n = len(prof)
    me.from_pydata([(x, y, z) for x in (-2.0, 2.0) for y, z in prof], [],
                   [(i, i + 1, n + i + 1, n + i) for i in range(n - 1)])
    me.shade_smooth()
    m, p = material("Board", srgb("#e9e1d6"), 0.7)
    p.inputs["Specular IOR Level"].default_value = 0.25
    link("Cyc", me).data.materials.append(m)


def area(name, energy, color, loc, size):
    ld = bpy.data.lights.new(name, "AREA")
    ld.energy, ld.color, ld.size = energy, color, size
    ob = link(name, ld)
    ob.location = loc
    ob.rotation_euler = (Vector((0, 0, 0.02)) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()


def build_lights():
    area("Key", 7.0, (1.0, 0.95, 0.88), (-0.45, -0.35, 0.75), 0.6)
    area("Fill", 1.5, (0.88, 0.93, 1.0), (0.7, -0.3, 0.35), 0.8)
    area("Rim", 3.5, (1.0, 0.97, 0.92), (0.2, 0.7, 0.45), 0.5)


def build_camera():
    cd = bpy.data.cameras.new("Cam")
    cd.lens, cd.clip_start = 50, 0.01
    cd.dof.use_dof, cd.dof.aperture_fstop = True, 9.0
    cam = link("Cam", cd)
    sc.camera = cam
    for f in range(1, FRAMES + 1):
        u = (f - 1) / (FRAMES - 1)
        r = smooth((f - 140) / 100)
        az = math.radians(-32 + 28 * u)
        el = math.radians(30 + 46 * r)
        dist = 0.42 + 0.2 * r
        tgt = Vector((0.0, 0.0, 0.022 - 0.018 * r))
        p = tgt + Vector((math.sin(az) * math.cos(el), -math.cos(az) * math.cos(el), math.sin(el))) * dist
        cam.location = p
        cam.rotation_euler = (tgt - p).to_track_quat("-Z", "Y").to_euler()
        cd.dof.focus_distance = dist
        cam.keyframe_insert("location", frame=f)
        cam.keyframe_insert("rotation_euler", frame=f)
        cd.keyframe_insert("dof.focus_distance", frame=f)


build_stage()
build_pieces(sand_material())
animate_scraper(build_scraper())
build_lights()
build_camera()
if TESTS:
    for f in TESTS:
        sc.frame_set(f)
        sc.render.filepath = OUT + f"/test_{f:04d}.png"
        bpy.ops.render.render(write_still=True)
else:
    bpy.ops.render.render(animation=True)
print("RENDER COMPLETE")
