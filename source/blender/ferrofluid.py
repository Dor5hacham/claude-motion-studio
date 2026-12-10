# Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
# SPDX-License-Identifier: MIT

# Builds a ferrofluid macro shot in Eevee. A puddle of glossy black ferrofluid lies on a clear glass
# plate; a nickel disc magnet rises under the plate, the fluid gathers into a mound and grows
# Rosensweig spikes on a hexagonal lattice, first a field of small cones, then, when the magnet
# snaps up to the glass, tall needles that lean out along the field lines. Every spike is a damped
# spring toward a height set by the field strength under it, solved in NumPy; a frame handler
# writes the heights into a 300,000-vertex polar mesh. Coral and cyan rim lights, macro lens.
# Usage: blender -b -P ferrofluid.py -- <out_dir> [test_frame[,test_frame...]]
import bpy, sys, math, time, os
import numpy as np
from mathutils import Vector

argv = sys.argv[sys.argv.index("--") + 1:]
OUT = os.path.abspath(argv[0])
TESTS = [int(x) for x in argv[1].split(",")] if len(argv) > 1 else []
FPS, FRAMES = 30, 240
NR, NS, LAT, KMAX = 300, 1024, 0.0065, 10
R0, R1, H0, EDGE_W, MOUND, MOUND_S = 0.044, 0.033, 0.0026, 0.0021, 0.0065, 0.016
SPIKE_H, B_CRIT, LEAN, JIT = 0.0105, 0.06, 0.42, 0.0004
D_END, OMEGA, ZETA, SUB = 0.0145, 2 * math.pi * 1.8, 0.2, 4
GLASS_T, GLASS_R, FLOOR_Z, MAG_R, MAG_H = 0.006, 0.072, -0.09, 0.016, 0.012
MAG_KEYS = [(1, -0.066), (8, -0.066), (118, -0.027), (150, -0.027), (164, -D_END), (FRAMES + 1, -D_END)]
CORAL, CYAN, AMBER, NAVY = (1.0, 0.25, 0.12), (0.12, 0.72, 0.95), (1.0, 0.62, 0.2), (0.012, 0.011, 0.04, 1)
rng = np.random.default_rng(11)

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


def magnet_z(f):
    for a, b in zip(MAG_KEYS[:-1], MAG_KEYS[1:]):
        if f <= b[0]:
            s = min(max((f - a[0]) / (b[0] - a[0]), 0.0), 1.0)
            s = s * s * s * (s * (6 * s - 15) + 10)
            return a[1] + (b[1] - a[1]) * s
    return MAG_KEYS[-1][1]


def field(r, zm):
    d = max(-zm, D_END)
    return (D_END / np.sqrt(d * d + r * r)) ** 2.2


def lattice():
    q, s = np.meshgrid(np.arange(-KMAX, KMAX + 1), np.arange(-KMAX, KMAX + 1), indexing="ij")
    c = np.column_stack([(q + s * 0.5).ravel(), (s * math.sqrt(3) / 2).ravel()]) * LAT
    keep = np.hypot(c[:, 0], c[:, 1]) < R0 + LAT
    table = np.full((2 * KMAX + 1) ** 2, -1, dtype=np.int64)
    table[np.nonzero(keep)[0]] = np.arange(int(keep.sum()))
    centers = c[keep] + rng.uniform(-JIT, JIT, (int(keep.sum()), 2))
    return centers, table.reshape(2 * KMAX + 1, 2 * KMAX + 1)


def simulate(centers):
    n = len(centers)
    rc = np.hypot(centers[:, 0], centers[:, 1])
    amp = np.zeros((FRAMES + 2, n), dtype=np.float32)
    glob = np.zeros((FRAMES + 2, 2), dtype=np.float32)
    a, v = np.zeros(n), np.zeros(n)
    t0 = time.time()
    for f in range(0, FRAMES + 2):
        for k in range(SUB):
            zm = magnet_z(f - 1 + (k + 1) / SUB)
            b0 = float(field(np.zeros(1), zm)[0])
            rad = R0 - (R0 - R1) * b0 ** 0.7
            mask = np.clip((rad - rc - 0.003) / 0.008, 0.0, 1.0)
            tgt = SPIKE_H * np.clip((field(rc, zm) - B_CRIT) / (1 - B_CRIT), 0.0, 1.0) ** 0.55 * mask ** 2
            v += (OMEGA * OMEGA * (tgt - a) - 2 * ZETA * OMEGA * v) / (FPS * SUB)
            a = np.maximum(a + v / (FPS * SUB), 0.0)
        amp[f] = a
        glob[f] = (rad, MOUND * b0)
    print(f"Spike solve {time.time() - t0:.2f}s for {n} spikes")
    return amp, glob


def link(name, data):
    ob = bpy.data.objects.new(name, data)
    sc.collection.objects.link(ob)
    return ob


def polar_mesh():
    me = bpy.data.meshes.new("Ferrofluid")
    nv = 1 + NR * NS
    me.vertices.add(nv)
    k = np.arange(NS)
    fan = np.column_stack([np.zeros(NS, dtype=np.int64), 1 + k, 1 + (k + 1) % NS])
    j = np.arange(NR - 1)[:, None]
    a, b = 1 + j * NS + k, 1 + j * NS + (k + 1) % NS
    quads = np.stack([a, a + NS, b + NS, b], axis=-1).reshape(-1, 4)
    loops = np.concatenate([fan.ravel(), quads.ravel()]).astype(np.int32)
    starts = np.concatenate([np.arange(NS) * 3, NS * 3 + np.arange(len(quads)) * 4]).astype(np.int32)
    me.loops.add(len(loops))
    me.loops.foreach_set("vertex_index", loops)
    me.polygons.add(len(starts))
    me.polygons.foreach_set("loop_start", starts)
    me.update(calc_edges=True)
    me.shade_smooth()
    s = np.concatenate([[0.0], np.repeat(np.arange(1, NR + 1) / NR, NS)])
    th = np.concatenate([[0.0], np.tile(k * 2 * math.pi / NS, NR)])
    return me, s, np.cos(th), np.sin(th)


def make_handler(me, geo, centers, table, amp, glob):
    s, cs, sn = geo
    rho = LAT * 0.5 - JIT - 0.0001
    co = np.zeros((len(s), 3), dtype=np.float32)

    def place(scene, depsgraph=None):
        t = min(max(scene.frame_current + scene.frame_subframe, 0.0), FRAMES)
        f0 = int(t)
        w = t - f0
        f1 = min(f0 + 1, FRAMES + 1)
        rad, mound = glob[f0] * (1 - w) + glob[f1] * w
        a = amp[f0] * (1 - w) + amp[f1] * w
        r = s * rad
        x, y = r * cs, r * sn
        fs = 2 * y / (LAT * math.sqrt(3))
        fq = x / LAT - fs * 0.5
        cube = np.stack([fq, fs, -fq - fs])
        rd = np.round(cube)
        err = np.abs(rd - cube)
        big = np.argmax(err, axis=0)
        rd[0] = np.where(big == 0, -rd[1] - rd[2], rd[0])
        rd[1] = np.where(big == 1, -rd[0] - rd[2], rd[1])
        qi = np.clip(rd[0].astype(np.int64) + KMAX, 0, 2 * KMAX)
        si = np.clip(rd[1].astype(np.int64) + KMAX, 0, 2 * KMAX)
        idx = table[qi, si]
        ok = idx >= 0
        cx, cy = centers[np.maximum(idx, 0), 0], centers[np.maximum(idx, 0), 1]
        u = np.hypot(x - cx, y - cy) / rho
        spike = np.where(ok & (u < 1.0), a[np.maximum(idx, 0)] * (1.0 - np.minimum(u, 1.0)) ** 2, 0.0)
        base = H0 * np.tanh(np.maximum(rad - r, 0.0) / EDGE_W) + mound * np.exp(-(r / MOUND_S) ** 2)
        push = 1.0 + LEAN * spike * np.clip(r / R1, 0.0, 1.0) / np.maximum(r, 1e-5)
        co[:, 0], co[:, 1], co[:, 2] = x * push, y * push, base + spike
        me.vertices.foreach_set("co", co.ravel())
        me.update()
    return place


def material(name, color, rough, metal=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    p = next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    p.inputs["Base Color"].default_value = color
    p.inputs["Roughness"].default_value = rough
    p.inputs["Metallic"].default_value = metal
    return m, p


def fluid_material():
    m, p = material("Ferrofluid", (0.006, 0.006, 0.007, 1), 0.05)
    p.inputs["IOR"].default_value = 1.75
    p.inputs["Specular IOR Level"].default_value = 0.85
    p.inputs["Coat Weight"].default_value = 0.6
    p.inputs["Coat Roughness"].default_value = 0.02
    return m


def glass_material():
    m = bpy.data.materials.new("Glass")
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.remove(next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED"))
    clear = nt.nodes.new("ShaderNodeBsdfTransparent")
    clear.inputs["Color"].default_value = (0.9, 0.97, 0.95, 1)
    gloss = nt.nodes.new("ShaderNodeBsdfGlossy")
    gloss.inputs["Roughness"].default_value = 0.03
    lw = nt.nodes.new("ShaderNodeLayerWeight")
    lw.inputs["Blend"].default_value = 0.05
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
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=loc)
    ob = bpy.context.object
    ob.name = name
    ob.scale = size
    bpy.ops.object.transform_apply(scale=True)
    bv = ob.modifiers.new("Bevel", "BEVEL")
    bv.width, bv.segments = bevel, 3
    ob.data.materials.append(mat)
    return ob


def build_cyc():
    prof = [(-1.2, 0.0), (0.18, 0.0)]
    for i in range(1, 17):
        a = i / 16 * math.pi / 2
        prof.append((0.18 + 0.3 * math.sin(a), 0.3 - 0.3 * math.cos(a)))
    prof.append((0.48, 1.2))
    me = bpy.data.meshes.new("Cyc")
    verts = [(x, y, z + FLOOR_Z) for x in (-1.5, 1.5) for y, z in prof]
    n = len(prof)
    faces = [(i, i + 1, n + i + 1, n + i) for i in range(n - 1)]
    me.from_pydata(verts, [], faces)
    me.shade_smooth()
    cyc = link("Cyc", me)
    m, p = material("Backdrop", NAVY, 0.6)
    p.inputs["Specular IOR Level"].default_value = 0.2
    nt = m.node_tree
    geo = nt.nodes.new("ShaderNodeNewGeometry")
    dist = nt.nodes.new("ShaderNodeVectorMath")
    dist.operation = "DISTANCE"
    dist.inputs[1].default_value = (0.0, 0.24, FLOOR_Z + 0.02)
    nt.links.new(geo.outputs["Position"], dist.inputs[0])
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].color = (*AMBER, 1)
    ramp.color_ramp.elements[1].position, ramp.color_ramp.elements[1].color = 0.3, (0.012, 0.014, 0.05, 1)
    e = ramp.color_ramp.elements.new(0.1)
    e.color = (CORAL[0] * 0.45, CORAL[1] * 0.3, CORAL[2] * 0.45, 1)
    nt.links.new(dist.outputs["Value"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], p.inputs["Emission Color"])
    p.inputs["Emission Strength"].default_value = 0.6
    cyc.data.materials.append(m)


def build_stage():
    world = bpy.data.worlds.new("World")
    sc.world = world
    world.use_nodes = True
    wn, wl = world.node_tree.nodes, world.node_tree.links.new
    bg = wn["Background"]
    bg.inputs["Color"].default_value = (0.004, 0.004, 0.007, 1)
    env = wn.new("ShaderNodeBackground")
    env.inputs["Color"].default_value = (0.09, 0.05, 0.03, 1)
    lp, mix = wn.new("ShaderNodeLightPath"), wn.new("ShaderNodeMixShader")
    wl(lp.outputs["Is Camera Ray"], mix.inputs["Fac"])
    wl(env.outputs[0], mix.inputs[1])
    wl(bg.outputs[0], mix.inputs[2])
    wl(mix.outputs[0], wn["World Output"].inputs["Surface"])
    build_cyc()
    bpy.ops.mesh.primitive_cylinder_add(vertices=192, radius=GLASS_R, depth=GLASS_T, location=(0, 0, -GLASS_T / 2))
    glass = bpy.context.object
    bv = glass.modifiers.new("Bevel", "BEVEL")
    bv.width, bv.segments = 0.0015, 3
    glass.data.materials.append(glass_material())
    chrome, _ = material("Chrome", (0.9, 0.9, 0.92, 1), 0.1, 1.0)
    posts = [glass]
    for i in range(3):
        a = math.radians(90 + 120 * i)
        h = -GLASS_T - FLOOR_Z
        loc = ((GLASS_R - 0.009) * math.cos(a), (GLASS_R - 0.009) * math.sin(a), FLOOR_Z + h / 2)
        bpy.ops.mesh.primitive_cylinder_add(vertices=48, radius=0.0045, depth=h, location=loc)
        bpy.context.object.data.materials.append(chrome)
        posts.append(bpy.context.object)
    return posts


def build_magnet():
    nickel, _ = material("Nickel", (0.78, 0.76, 0.72, 1), 0.16, 1.0)
    rod_m, _ = material("Rod", (0.02, 0.02, 0.022, 1), 0.35, 0.6)
    bpy.ops.mesh.primitive_cylinder_add(vertices=96, radius=MAG_R, depth=MAG_H)
    mag = bpy.context.object
    bv = mag.modifiers.new("Bevel", "BEVEL")
    bv.width, bv.segments = 0.0012, 4
    mag.data.materials.append(nickel)
    for poly in mag.data.polygons:
        poly.use_smooth = True
    bpy.ops.mesh.primitive_cylinder_add(vertices=32, radius=0.003, depth=0.1, location=(0, 0, -0.05 - MAG_H / 2))
    rod = bpy.context.object
    rod.data.materials.append(rod_m)
    rod.parent = mag
    for f in range(1, FRAMES + 1):
        mag.location = (0, 0, magnet_z(f))
        mag.keyframe_insert("location", frame=f)
    return [mag, rod]


def area(name, energy, color, loc, size, spread, size_y, lit):
    aim = (0, 0, 0.004)
    ld = bpy.data.lights.new(name, "AREA")
    ld.energy, ld.color, ld.size, ld.spread = energy, color, size, math.radians(spread)
    if size_y:
        ld.shape, ld.size_y = "RECTANGLE", size_y
    ob = link(name, ld)
    ob.location = loc
    ob.rotation_euler = (Vector(aim) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    ob.light_linking.receiver_collection = lit
    return ob


def lit_set(name, obs):
    coll = bpy.data.collections.new(name)
    for ob in obs:
        coll.objects.link(ob)
    return coll


def build_lights(fluid, stage, magnet):
    near = lit_set("LitFluid", [fluid])
    rim = lit_set("LitRim", [fluid] + magnet + stage)
    area("Top", 0.6, (1.0, 0.96, 0.9), (0.0, 0.1, 0.3), 0.28, 40.0, 0.022, near)
    area("RimCoral", 3.0, CORAL, (-0.26, 0.14, 0.07), 0.1, 35.0, 0.025, rim)
    area("RimCyan", 2.6, CYAN, (0.26, 0.16, 0.07), 0.1, 35.0, 0.025, rim)


def build_camera():
    cd = bpy.data.cameras.new("Cam")
    cd.lens, cd.clip_start = 85, 0.01
    cd.dof.use_dof, cd.dof.aperture_fstop = True, 7.1
    cam = link("Cam", cd)
    sc.camera = cam
    for f in range(1, FRAMES + 1):
        u = (f - 1) / (FRAMES - 1)
        u = 0.5 - 0.5 * math.cos(math.pi * u)
        az, el, dist = math.radians(-14 + 22 * u), math.radians(30 - 7 * u), 0.46 - 0.15 * u
        tgt = Vector((0.0, 0.0, -0.012 + 0.012 * u))
        p = tgt + Vector((math.sin(az) * math.cos(el), -math.cos(az) * math.cos(el), math.sin(el))) * dist
        cam.location = p
        cam.rotation_euler = (tgt - p).to_track_quat("-Z", "Y").to_euler()
        cd.dof.focus_distance = dist
        cam.keyframe_insert("location", frame=f)
        cam.keyframe_insert("rotation_euler", frame=f)
        cd.keyframe_insert("dof.focus_distance", frame=f)


STAGE = build_stage()
MAGNET = build_magnet()
CENTERS, TABLE = lattice()
AMP, GLOB = simulate(CENTERS)
FLUID, S, CS, SN = polar_mesh()
FLUID_OB = link("Ferrofluid", FLUID)
FLUID_OB.data.materials.append(fluid_material())
build_lights(FLUID_OB, STAGE, MAGNET)
build_camera()
bpy.app.handlers.frame_change_pre.append(make_handler(FLUID, (S, CS, SN), CENTERS, TABLE, AMP, GLOB))
if TESTS:
    for f in TESTS:
        sc.frame_set(f)
        sc.render.filepath = OUT + f"/test_{f:04d}.png"
        bpy.ops.render.render(write_still=True)
else:
    bpy.ops.render.render(animation=True)
print("RENDER COMPLETE")
