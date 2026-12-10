# Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
# SPDX-License-Identifier: MIT

# Builds a sand harmonograph in Eevee. A copper funnel hangs on three strings from a long
# pendulum and pours a thin stream of dark sand onto a tray of pale sand. Its path is the damped
# harmonograph sum x(t) = A1 sin(f1 t + p1) e^(-d1 t) + A2 sin(f2 t + p2) e^(-d2 t), the same for
# y, so the drawn line is a four-lobed rosette that shrinks as the swing decays. The line is a
# curve with a sand-ridge bevel profile whose end grows with time and whose radius follows the sand
# laid per unit length; Geometry Nodes grains spill along its edges as the funnel passes. Warm
# late-afternoon sun; the camera looks down, then tilts low to show the relief.
# Usage: blender -b -P harmonograph.py -- <out_dir> [test_frame[,test_frame...]]
import bpy, bmesh, sys, math, os
import numpy as np
from mathutils import Vector

argv = sys.argv[sys.argv.index("--") + 1:]
OUT = os.path.abspath(argv[0])
TESTS = [int(x) for x in argv[1].split(",")] if len(argv) > 1 else []
FPS, FRAMES = 30, 240
W0 = 2 * math.pi * 0.55
FX, AX, PX, DX = (3.0, 1.0), (0.1, 0.15), (0.0, math.pi / 2), (0.06, 0.15)
FY, AY, PY, DY = (3.03, 1.0), (0.1, 0.15), (math.pi / 2, 0.3), (0.06, 0.15)
PIVOT_Z, TIP_Z, KNOT_H, SAMPLES = 3.2, 0.07, 0.22, 240
LINE_W, LINE_H, TRAY, SPILL = 0.0048, 0.0021, 0.78, 60000
TILT_F = 150

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.edit.keyframe_new_interpolation_type = "LINEAR"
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


def path(t):
    x = sum(a * np.sin(f * W0 * t + p) * np.exp(-d * t) for f, a, p, d in zip(FX, AX, PX, DX))
    y = sum(a * np.sin(f * W0 * t + p) * np.exp(-d * t) for f, a, p, d in zip(FY, AY, PY, DY))
    return x, y


def link(name, data):
    ob = bpy.data.objects.new(name, data)
    sc.collection.objects.link(ob)
    return ob


def material(name, color, rough, metal=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    p = next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    p.inputs["Base Color"].default_value = color
    p.inputs["Roughness"].default_value = rough
    p.inputs["Metallic"].default_value = metal
    return m, p


def sand_material(name, dark, light, scale, bump):
    m, p = material(name, dark, 1.0)
    p.inputs["Specular IOR Level"].default_value = 0.25
    nt = m.node_tree
    nz = nt.nodes.new("ShaderNodeTexNoise")
    nz.inputs["Scale"].default_value = scale
    nz.inputs["Detail"].default_value = 6.0
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position, ramp.color_ramp.elements[0].color = 0.3, dark
    ramp.color_ramp.elements[1].position, ramp.color_ramp.elements[1].color = 0.7, light
    nt.links.new(nz.outputs["Fac"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], p.inputs["Base Color"])
    bp = nt.nodes.new("ShaderNodeBump")
    bp.inputs["Strength"].default_value = bump
    bp.inputs["Distance"].default_value = 0.0006
    nt.links.new(nz.outputs["Fac"], bp.inputs["Height"])
    swell = nt.nodes.new("ShaderNodeTexNoise")
    swell.inputs["Scale"].default_value = 11.0
    swell.inputs["Detail"].default_value = 3.0
    bp2 = nt.nodes.new("ShaderNodeBump")
    bp2.inputs["Strength"].default_value = 0.4
    bp2.inputs["Distance"].default_value = 0.004
    nt.links.new(swell.outputs["Fac"], bp2.inputs["Height"])
    nt.links.new(bp2.outputs["Normal"], bp.inputs["Normal"])
    nt.links.new(bp.outputs["Normal"], p.inputs["Normal"])
    return m


def wood_material(name, dark, light):
    m, p = material(name, dark, 0.7)
    p.inputs["Specular IOR Level"].default_value = 0.2
    nt = m.node_tree
    wave = nt.nodes.new("ShaderNodeTexWave")
    wave.inputs["Scale"].default_value = 6.0
    wave.inputs["Distortion"].default_value = 9.0
    wave.inputs["Detail"].default_value = 4.0
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].color, ramp.color_ramp.elements[1].color = dark, light
    nt.links.new(wave.outputs["Fac"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], p.inputs["Base Color"])
    return m


def build_world():
    world = bpy.data.worlds.new("World")
    sc.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes["Background"]
    bg.inputs["Color"].default_value = (0.42, 0.52, 0.68, 1)
    bg.inputs["Strength"].default_value = 0.35


def box(name, size, loc, mat):
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=loc)
    ob = bpy.context.object
    ob.name = name
    ob.scale = size
    bpy.ops.object.transform_apply(scale=True)
    ob.modifiers.new("Bevel", "BEVEL").width = 0.003
    ob.data.materials.append(mat)
    return ob


def build_tray():
    bed_m = sand_material("PaleSand", (0.64, 0.55, 0.42, 1), (0.86, 0.79, 0.66, 1), 1400.0, 0.6)
    bpy.ops.mesh.primitive_plane_add(size=TRAY, location=(0, 0, 0))
    bpy.context.object.data.materials.append(bed_m)
    oak = wood_material("Oak", (0.5, 0.34, 0.2, 1), (0.6, 0.42, 0.26, 1))
    h, w, half = 0.06, 0.03, TRAY / 2
    for i, (sx, sy, x, y) in enumerate([(TRAY + 2 * w, w, 0, half + w / 2), (TRAY + 2 * w, w, 0, -half - w / 2),
                                        (w, TRAY, half + w / 2, 0), (w, TRAY, -half - w / 2, 0)]):
        box(f"Wall{i}", (sx, sy, h), (x, y, h / 2 - 0.025), oak)
    walnut = wood_material("Walnut", (0.05, 0.028, 0.016, 1), (0.13, 0.075, 0.045, 1))
    bpy.ops.mesh.primitive_plane_add(size=12.0, location=(0, 0, -0.025))
    bpy.context.object.data.materials.append(walnut)


def rod(name, p0, p1, r, mat, parent):
    p0, p1 = Vector(p0), Vector(p1)
    bpy.ops.mesh.primitive_cylinder_add(vertices=12, radius=r, depth=(p1 - p0).length, location=(p0 + p1) / 2)
    ob = bpy.context.object
    ob.name = name
    ob.rotation_euler = (p1 - p0).to_track_quat("Z", "Y").to_euler()
    ob.data.materials.append(mat)
    ob.parent = parent
    return ob


def funnel_mesh():
    bm = bmesh.new()
    prof = [(0.0028, 0.0), (0.003, 0.018), (0.0065, 0.026), (0.04, 0.07), (0.042, 0.075)]
    vs = [bm.verts.new((r, 0.0, z)) for r, z in prof]
    es = [bm.edges.new((vs[i], vs[i + 1])) for i in range(len(vs) - 1)]
    bmesh.ops.spin(bm, geom=vs + es, cent=(0, 0, 0), axis=(0, 0, 1), angle=2 * math.pi, steps=72,
                   use_merge=True)
    me = bpy.data.meshes.new("Funnel")
    bm.to_mesh(me)
    bm.free()
    for poly in me.polygons:
        poly.use_smooth = True
    return me


def build_pendulum():
    length = PIVOT_Z - TIP_Z
    bob = link("Bob", None)
    bob.location = (0, 0, PIVOT_Z)
    bob.rotation_mode = "QUATERNION"
    copper, _ = material("Copper", (0.93, 0.6, 0.42, 1), 0.26, 1.0)
    cord, _ = material("Cord", (0.85, 0.8, 0.7, 1), 0.8)
    funnel = link("Funnel", funnel_mesh())
    funnel.data.materials.append(copper)
    funnel.location = (0, 0, -length)
    funnel.parent = bob
    sol = funnel.modifiers.new("Solidify", "SOLIDIFY")
    sol.thickness, sol.offset = 0.0012, -1.0
    dark = sand_material("DarkSand", (0.02, 0.018, 0.016, 1), (0.075, 0.066, 0.056, 1), 2400.0, 1.0)
    bpy.ops.mesh.primitive_circle_add(vertices=48, radius=0.034, fill_type="NGON", location=(0, 0, -length + 0.06))
    inside = bpy.context.object
    inside.data.materials.append(dark)
    inside.parent = bob
    rim_z, knot_z = -length + 0.075, -length + 0.075 + KNOT_H
    for k in range(3):
        a = 2 * math.pi * k / 3 + 0.4
        rod(f"Cord{k}", (0.041 * math.cos(a), 0.041 * math.sin(a), rim_z), (0, 0, knot_z), 0.0009, cord, bob)
    rod("CordMain", (0, 0, knot_z), (0, 0, 0), 0.0012, cord, bob)
    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.0035, location=(0, 0, knot_z))
    bpy.context.object.data.materials.append(cord)
    bpy.context.object.parent = bob
    return bob, length, dark


def stream_material():
    m, p = material("Stream", (0.03, 0.026, 0.022, 1), 0.9)
    nt = m.node_tree
    tc = nt.nodes.new("ShaderNodeTexCoord")
    mp = nt.nodes.new("ShaderNodeMapping")
    mp.inputs["Scale"].default_value = (1.0, 1.0, 0.3)
    nz = nt.nodes.new("ShaderNodeTexNoise")
    nz.noise_dimensions = "4D"
    nz.inputs["Scale"].default_value = 1100.0
    nt.links.new(tc.outputs["Object"], mp.inputs["Vector"])
    nt.links.new(mp.outputs["Vector"], nz.inputs["Vector"])
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position, ramp.color_ramp.elements[1].position = 0.5, 0.66
    nt.links.new(nz.outputs["Fac"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], p.inputs["Alpha"])
    for f, w in [(1, 0.0), (FRAMES, 30.0)]:
        nz.inputs["W"].default_value = w
        nz.inputs["W"].keyframe_insert("default_value", frame=f)
    return m


def build_stream():
    bpy.ops.mesh.primitive_cylinder_add(vertices=16, radius=0.0018, depth=1.0, location=(0, 0, 0.5))
    ob = bpy.context.object
    ob.name = "Stream"
    bpy.context.scene.cursor.location = (0, 0, 0)
    bpy.ops.object.origin_set(type="ORIGIN_CURSOR")
    ob.data.materials.append(stream_material())
    return ob


def line_radii(x, y):
    v = np.hypot(np.gradient(x), np.gradient(y)) * SAMPLES
    return np.clip(np.sqrt(np.median(v) / np.maximum(v, 1e-6)), 0.6, 1.6)


def ridge_profile():
    cu = bpy.data.curves.new("Ridge", "CURVE")
    sp = cu.splines.new("POLY")
    xs = np.linspace(-1.0, 1.0, 17)
    sp.points.add(len(xs) - 1)
    co = np.column_stack([xs * LINE_W, LINE_H * (np.exp(-(xs / 0.5) ** 2) - 0.1), np.zeros(len(xs)), np.ones(len(xs))])
    sp.points.foreach_set("co", co.astype(np.float32).ravel())
    ob = link("Ridge", cu)
    ob.hide_render = True
    return ob


def build_line(dark):
    n = (FRAMES - 1) * SAMPLES // FPS + 1
    t = np.linspace(0.0, (FRAMES - 1) / FPS, n)
    x, y = path(t)
    cu = bpy.data.curves.new("Line", "CURVE")
    cu.dimensions, cu.twist_mode = "3D", "Z_UP"
    cu.bevel_mode, cu.bevel_object = "OBJECT", ridge_profile()
    cu.bevel_factor_mapping_end = "RESOLUTION"
    sp = cu.splines.new("POLY")
    sp.points.add(n - 1)
    co = np.column_stack([x, y, np.zeros(n), np.ones(n)]).astype(np.float32)
    sp.points.foreach_set("co", co.ravel())
    sp.points.foreach_set("radius", line_radii(x, y).astype(np.float32))
    cu.materials.append(dark)
    ob = link("Line", cu)
    for f in range(1, FRAMES + 1):
        cu.bevel_factor_end = max((f - 1) / (FRAMES - 1), 1e-4)
        cu.keyframe_insert("bevel_factor_end", frame=f)
    return ob


def spill_nodes(dark):
    ng = bpy.data.node_groups.new("Spill", "GeometryNodeTree")
    ng.interface.new_socket(name="Geometry", in_out="INPUT", socket_type="NodeSocketGeometry")
    ng.interface.new_socket(name="Geometry", in_out="OUTPUT", socket_type="NodeSocketGeometry")
    nn, lk = ng.nodes, ng.links.new
    gin, gout = nn.new("NodeGroupInput"), nn.new("NodeGroupOutput")
    born = nn.new("GeometryNodeInputNamedAttribute")
    born.data_type, born.inputs["Name"].default_value = "FLOAT", "born"
    now = nn.new("GeometryNodeInputSceneTime")
    later = nn.new("FunctionNodeCompare")
    later.data_type, later.operation = "FLOAT", "GREATER_THAN"
    lk(born.outputs["Attribute"], later.inputs[0])
    lk(now.outputs["Frame"], later.inputs[1])
    cut = nn.new("GeometryNodeDeleteGeometry")
    cut.domain = "POINT"
    lk(gin.outputs[0], cut.inputs["Geometry"])
    lk(later.outputs[0], cut.inputs["Selection"])
    ico = nn.new("GeometryNodeMeshIcoSphere")
    ico.inputs["Radius"].default_value, ico.inputs["Subdivisions"].default_value = 1.0, 1
    size = nn.new("GeometryNodeInputNamedAttribute")
    size.data_type, size.inputs["Name"].default_value = "FLOAT", "size"
    inst = nn.new("GeometryNodeInstanceOnPoints")
    lk(cut.outputs[0], inst.inputs["Points"])
    lk(ico.outputs["Mesh"], inst.inputs["Instance"])
    lk(size.outputs["Attribute"], inst.inputs["Scale"])
    sm = nn.new("GeometryNodeSetMaterial")
    sm.inputs["Material"].default_value = dark
    lk(inst.outputs[0], sm.inputs["Geometry"])
    lk(sm.outputs[0], gout.inputs[0])
    return ng


def build_spill(dark):
    rng = np.random.default_rng(5)
    t = np.sort(rng.uniform(0.0, (FRAMES - 1) / FPS, SPILL))
    x, y = path(t)
    dx, dy = path(t + 1e-3)
    nx, ny = -(dy - y), dx - x
    nl = np.maximum(np.hypot(nx, ny), 1e-9)
    side = rng.choice([-1.0, 1.0], SPILL) * (0.45 + np.abs(rng.normal(0.0, 0.45, SPILL))) * LINE_W
    co = np.column_stack([x + nx / nl * side, y + ny / nl * side, np.full(SPILL, 0.0002)]).astype(np.float32)
    me = bpy.data.meshes.new("Spill")
    me.vertices.add(SPILL)
    me.vertices.foreach_set("co", co.ravel())
    me.attributes.new("born", "FLOAT", "POINT").data.foreach_set("value", (t * FPS + 1).astype(np.float32))
    size = rng.uniform(0.00035, 0.0007, SPILL).astype(np.float32)
    me.attributes.new("size", "FLOAT", "POINT").data.foreach_set("value", size)
    ob = link("Spill", me)
    ob.modifiers.new("Spill", "NODES").node_group = spill_nodes(dark)
    return ob


def animate_pendulum(bob, length, stream):
    for f in range(0, FRAMES + 2):
        x, y = path(np.array([(f - 1) / FPS]))
        x, y = float(x[0]), float(y[0])
        d = Vector((x, y, -math.sqrt(length * length - x * x - y * y)))
        bob.rotation_quaternion = Vector((0, 0, -1)).rotation_difference(d)
        bob.keyframe_insert("rotation_quaternion", frame=f)
        stream.location = (x, y, 0.0)
        stream.scale = (1.0, 1.0, PIVOT_Z + d.z)
        stream.keyframe_insert("location", frame=f)
        stream.keyframe_insert("scale", frame=f)


def build_lights():
    sd = bpy.data.lights.new("Sun", "SUN")
    sd.energy, sd.color, sd.angle = 4.2, (1.0, 0.74, 0.5), math.radians(1.2)
    sun = link("Sun", sd)
    sun.rotation_euler = Vector((0.62, -0.55, -0.4)).to_track_quat("-Z", "Y").to_euler()


def smooth(a, b, x):
    u = min(max((x - a) / (b - a), 0.0), 1.0)
    return u * u * (3 - 2 * u)


def build_camera():
    cd = bpy.data.cameras.new("Cam")
    cd.lens, cd.clip_start = 50, 0.02
    cd.dof.use_dof = True
    cam = link("Cam", cd)
    sc.camera = cam
    for f in range(1, FRAMES + 1):
        u, s = (f - 1) / (FRAMES - 1), smooth(TILT_F - 20, FRAMES, f)
        az = math.radians(-8 + 14 * u + 26 * s)
        el = math.radians(80 - 66 * s)
        dist = 1.5 - 0.52 * s
        tgt = Vector((0.0, 0.03 * s, 0.05 * s))
        p = tgt + Vector((math.sin(az) * math.cos(el), -math.cos(az) * math.cos(el), math.sin(el))) * dist
        cam.location = p
        cam.rotation_euler = (tgt - p).to_track_quat("-Z", "Y").to_euler()
        cd.dof.focus_distance = dist
        cd.dof.aperture_fstop = 5.6 - 2.4 * s
        cam.keyframe_insert("location", frame=f)
        cam.keyframe_insert("rotation_euler", frame=f)
        cd.keyframe_insert("dof.focus_distance", frame=f)
        cd.keyframe_insert("dof.aperture_fstop", frame=f)


build_world()
build_tray()
BOB, LENGTH, DARK = build_pendulum()
STREAM = build_stream()
build_line(DARK)
build_spill(DARK)
animate_pendulum(BOB, LENGTH, STREAM)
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
