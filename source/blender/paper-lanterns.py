# Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
# SPDX-License-Identifier: MIT

# Builds a dusk lake in Eevee with forty glowing paper sky lanterns. Some already drift high, the
# rest lift off just above the water one after another, ease into a buoyant climb, sway and turn
# in a light wind. Each lantern is a faceted paper shell whose emission is brightest at the open
# base and flickers with 4D noise, with a point light inside that lights the low mist. A layered
# mist volume thins with height, two hazy ridges stand on the far shore, the dusk sky glows warm at
# the horizon, and the rippled water reflects everything. The camera tilts up with the climb.
# Usage: blender -b -P paper-lanterns.py -- <out_dir> [test_frame[,test_frame...]]
import bpy, sys, math, os
import numpy as np
from mathutils import Vector

argv = sys.argv[sys.argv.index("--") + 1:]
OUT = os.path.abspath(argv[0])
TESTS = [int(x) for x in argv[1].split(",")] if len(argv) > 1 else []
FPS, FRAMES, COUNT = 30, 240, 40
CAM_Z, LANTERN_H, WIND = 1.3, 0.9, (0.35, 0.12)
rng = np.random.default_rng(21)

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.edit.keyframe_new_interpolation_type = "LINEAR"
sc = bpy.context.scene
sc.render.fps = FPS
sc.frame_start, sc.frame_end = 1, FRAMES
sc.render.resolution_x, sc.render.resolution_y = 1280, 720
engines = [e.identifier for e in sc.render.bl_rna.properties["engine"].enum_items]
sc.render.engine = "BLENDER_EEVEE" if "BLENDER_EEVEE" in engines else "BLENDER_EEVEE_NEXT"
ee = sc.eevee
ee.taa_render_samples = 64
for attr, val in [("use_raytracing", True), ("use_shadows", True), ("use_gtao", True),
                  ("volumetric_tile_size", "8"), ("volumetric_samples", 64), ("volumetric_start", 0.5),
                  ("volumetric_end", 600.0), ("volumetric_sample_distribution", 0.9)]:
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


def link(name, data):
    ob = bpy.data.objects.new(name, data)
    sc.collection.objects.link(ob)
    return ob


def build_sky():
    world = bpy.data.worlds.new("World")
    sc.world = world
    world.use_nodes = True
    wn, wl = world.node_tree.nodes, world.node_tree.links.new
    tc = wn.new("ShaderNodeTexCoord")
    sep = wn.new("ShaderNodeSeparateXYZ")
    wl(tc.outputs["Generated"], sep.inputs[0])
    ramp = wn.new("ShaderNodeValToRGB")
    cr = ramp.color_ramp
    cr.elements[0].position, cr.elements[0].color = 0.0, srgb("#ff8a4c")
    cr.elements[1].position, cr.elements[1].color = 0.5, srgb("#05050d")
    for pos, hx in [(0.025, "#d9566a"), (0.07, "#6b3f86"), (0.16, "#262055"), (0.3, "#0f0e26")]:
        cr.elements.new(pos).color = srgb(hx)
    wl(sep.outputs["Z"], ramp.inputs["Fac"])
    glow = wn.new("ShaderNodeVectorMath")
    glow.operation = "DOT_PRODUCT"
    glow.inputs[1].default_value = Vector((0.45, 0.89, 0.06)).normalized()
    wl(tc.outputs["Generated"], glow.inputs[0])
    pw = wn.new("ShaderNodeMath")
    pw.operation, pw.use_clamp = "POWER", True
    pw.inputs[1].default_value = 36.0
    wl(glow.outputs["Value"], pw.inputs[0])
    add = wn.new("ShaderNodeMix")
    add.data_type, add.blend_type = "RGBA", "ADD"
    add.inputs["B"].default_value = srgb("#ffb070")
    wl(pw.outputs[0], add.inputs["Factor"])
    wl(ramp.outputs["Color"], add.inputs["A"])
    bg = wn["Background"]
    bg.inputs["Strength"].default_value = 0.55
    wl(add.outputs["Result"], bg.inputs["Color"])


def ridge(name, y, base, amp, seed, color):
    xs = np.linspace(-900.0, 900.0, 1441)
    r = np.random.default_rng(seed)
    hgt = np.zeros_like(xs)
    for k in range(1, 7):
        hgt += r.uniform(0.4, 1.0) / k * np.sin(xs / 900.0 * math.pi * k * 1.7 + r.uniform(0, 6.28))
    hgt = base + amp * (hgt - hgt.min()) / (hgt.max() - hgt.min()) + r.uniform(0.0, amp * 0.12, len(xs))
    verts = [(x, y, -2.0) for x in xs] + [(x, y + 0.02 * x, h) for x, h in zip(xs, hgt)]
    n = len(xs)
    me = bpy.data.meshes.new(name)
    me.from_pydata(verts, [], [(i, i + 1, n + i + 1, n + i) for i in range(n - 1)])
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    p = next(nd for nd in m.node_tree.nodes if nd.type == "BSDF_PRINCIPLED")
    p.inputs["Base Color"].default_value = color
    p.inputs["Roughness"].default_value = 1.0
    me.materials.append(m)
    link(name, me)


def build_water():
    bpy.ops.mesh.primitive_plane_add(size=2400.0, location=(0, 0, 0))
    water = bpy.context.object
    m = bpy.data.materials.new("Water")
    m.use_nodes = True
    nt = m.node_tree
    p = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
    p.inputs["Base Color"].default_value = (0.004, 0.005, 0.01, 1)
    p.inputs["Roughness"].default_value = 0.035
    p.inputs["IOR"].default_value = 1.33
    tc = nt.nodes.new("ShaderNodeTexCoord")
    mp = nt.nodes.new("ShaderNodeMapping")
    mp.inputs["Scale"].default_value = (0.9, 4.5, 1.0)
    nt.links.new(tc.outputs["Object"], mp.inputs["Vector"])
    nz = nt.nodes.new("ShaderNodeTexNoise")
    nz.noise_dimensions = "4D"
    nz.inputs["Scale"].default_value = 1.6
    nz.inputs["Detail"].default_value = 6.0
    nt.links.new(mp.outputs["Vector"], nz.inputs["Vector"])
    nz.inputs["W"].default_value = 0.0
    nz.inputs["W"].keyframe_insert("default_value", frame=1)
    nz.inputs["W"].default_value = 2.4
    nz.inputs["W"].keyframe_insert("default_value", frame=FRAMES)
    bp = nt.nodes.new("ShaderNodeBump")
    bp.inputs["Strength"].default_value = 0.22
    bp.inputs["Distance"].default_value = 0.1
    nt.links.new(nz.outputs["Fac"], bp.inputs["Height"])
    nt.links.new(bp.outputs["Normal"], p.inputs["Normal"])
    water.data.materials.append(m)
    return m


def build_mist():
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0, 260, 30))
    box = bpy.context.object
    box.scale = (1200, 600, 60)
    m = bpy.data.materials.new("Mist")
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.remove(next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED"))
    vol = nt.nodes.new("ShaderNodeVolumePrincipled")
    vol.inputs["Color"].default_value = (0.5, 0.56, 0.9, 1)
    tc = nt.nodes.new("ShaderNodeTexCoord")
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    nt.links.new(tc.outputs["Object"], sep.inputs[0])
    fall = nt.nodes.new("ShaderNodeMapRange")
    fall.inputs["From Min"].default_value, fall.inputs["From Max"].default_value = -0.5, 0.1
    fall.inputs["To Min"].default_value, fall.inputs["To Max"].default_value = 0.0022, 0.0001
    nt.links.new(sep.outputs["Z"], fall.inputs["Value"])
    nt.links.new(fall.outputs["Result"], vol.inputs["Density"])
    out = next(n for n in nt.nodes if n.type == "OUTPUT_MATERIAL")
    nt.links.new(vol.outputs[0], out.inputs["Volume"])
    box.data.materials.append(m)


def paper_material():
    m = bpy.data.materials.new("Paper")
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.remove(next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED"))
    tc = nt.nodes.new("ShaderNodeTexCoord")
    info = nt.nodes.new("ShaderNodeObjectInfo")
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    nt.links.new(tc.outputs["Generated"], sep.inputs[0])
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    cr = ramp.color_ramp
    cr.elements[0].color = (1.0, 0.78, 0.42, 1)
    cr.elements[1].color = (0.55, 0.12, 0.03, 1)
    cr.elements.new(0.35).color = (1.0, 0.42, 0.1, 1)
    cr.elements.new(0.86).color = (0.75, 0.2, 0.05, 1)
    cr.elements.new(0.9).color = (0.18, 0.04, 0.02, 1)
    nt.links.new(sep.outputs["Z"], ramp.inputs["Fac"])
    flick = nt.nodes.new("ShaderNodeTexNoise")
    flick.noise_dimensions = "4D"
    flick.inputs["Scale"].default_value = 0.6
    nt.links.new(info.outputs["Location"], flick.inputs["Vector"])
    flick.inputs["W"].default_value = 0.0
    flick.inputs["W"].keyframe_insert("default_value", frame=1)
    flick.inputs["W"].default_value = 14.0
    flick.inputs["W"].keyframe_insert("default_value", frame=FRAMES)
    gain = nt.nodes.new("ShaderNodeMapRange")
    gain.inputs["To Min"].default_value, gain.inputs["To Max"].default_value = 0.7, 2.0
    nt.links.new(flick.outputs["Fac"], gain.inputs["Value"])
    lw = nt.nodes.new("ShaderNodeLayerWeight")
    lw.inputs["Blend"].default_value = 0.5
    panel = nt.nodes.new("ShaderNodeMapRange")
    panel.inputs["To Min"].default_value, panel.inputs["To Max"].default_value = 0.7, 1.5
    nt.links.new(lw.outputs["Facing"], panel.inputs["Value"])
    level = nt.nodes.new("ShaderNodeMath")
    level.operation = "MULTIPLY"
    nt.links.new(gain.outputs["Result"], level.inputs[0])
    nt.links.new(panel.outputs["Result"], level.inputs[1])
    emit = nt.nodes.new("ShaderNodeEmission")
    nt.links.new(ramp.outputs["Color"], emit.inputs["Color"])
    nt.links.new(level.outputs[0], emit.inputs["Strength"])
    out = next(n for n in nt.nodes if n.type == "OUTPUT_MATERIAL")
    nt.links.new(emit.outputs[0], out.inputs["Surface"])
    return m


def lantern_mesh(mat):
    bpy.ops.mesh.primitive_cone_add(vertices=10, radius1=0.24, radius2=0.33, depth=LANTERN_H,
                                    end_fill_type="NGON", location=(0, 0, LANTERN_H / 2))
    ob = bpy.context.object
    me = ob.data
    me.materials.append(mat)
    bpy.data.objects.remove(ob)
    return me


def flight(launch, f):
    t = (f - 1) / FPS - launch
    rise = 0.0 if t <= 0 else (t * t / 4.0 if t < 2.0 else t - 1.0)
    return max(t, 0.0), rise


def place_lanterns(me):
    lanterns = []
    for i in range(COUNT):
        y = float(rng.uniform(3.0, 12.3) ** 2)
        x = float(rng.uniform(-0.62, 0.62) * y - 4.0)
        airborne = i < 24
        z0 = float(y * math.tan(math.radians(rng.uniform(2.0, 21.0)))) if airborne else 0.25
        launch = float(rng.uniform(-30.0, -2.0)) if airborne else float(rng.uniform(0.0, 5.5))
        speed = float(rng.uniform(0.55, 0.95))
        phase = rng.uniform(0.0, 6.28, 3)
        ob = link(f"Lantern_{i:02d}", me)
        ob.visible_shadow = False
        ld = bpy.data.lights.new(f"Flame_{i:02d}", "POINT")
        ld.color, ld.shadow_soft_size = (1.0, 0.5, 0.18), 0.15
        ld.use_shadow = False
        lamp = link(f"Flame_{i:02d}", ld)
        lamp.parent = ob
        lamp.location = (0, 0, 0.12)
        base = float(rng.uniform(120.0, 260.0))
        if airborne:
            z0 -= speed * (-launch - 1.0)
        lanterns.append((ob, ld, x, y, z0, launch, speed, phase, base))
    return lanterns


def animate_lanterns(lanterns):
    for ob, ld, x, y, z0, launch, speed, ph, base in lanterns:
        for f in range(1, FRAMES + 1):
            t, rise = flight(launch, f)
            s = (f - 1) / FPS
            ob.location = (x + WIND[0] * t + 0.15 * math.sin(0.7 * s + ph[0]),
                           y + WIND[1] * t, z0 + speed * rise + (0.0 if t > 0 else 0.03 * math.sin(2.0 * s + ph[1])))
            ob.rotation_euler = (0.06 * math.sin(0.9 * s + ph[1]), 0.06 * math.sin(0.8 * s + ph[2]), 0.25 * s + ph[0])
            ld.energy = base * (0.85 + 0.1 * math.sin(11.0 * s + ph[0]) + 0.05 * math.sin(23.0 * s + ph[2]))
            ob.keyframe_insert("location", frame=f)
            ob.keyframe_insert("rotation_euler", frame=f)
            ld.keyframe_insert("energy", frame=f)


def build_glow():
    ng = bpy.data.node_groups.new("Glow", "CompositorNodeTree")
    ng.interface.new_socket(name="Image", in_out="OUTPUT", socket_type="NodeSocketColor")
    rl = ng.nodes.new("CompositorNodeRLayers")
    glare = ng.nodes.new("CompositorNodeGlare")
    glare.inputs["Type"].default_value = "Bloom"
    glare.inputs["Threshold"].default_value = 0.6
    glare.inputs["Strength"].default_value = 0.6
    glare.inputs["Size"].default_value = 0.7
    out = ng.nodes.new("NodeGroupOutput")
    ng.links.new(rl.outputs["Image"], glare.inputs["Image"])
    ng.links.new(glare.outputs["Image"], out.inputs[0])
    sc.compositing_node_group = ng


def build_camera():
    cd = bpy.data.cameras.new("Cam")
    cd.lens, cd.clip_start, cd.clip_end = 32, 0.1, 3000.0
    cam = link("Cam", cd)
    sc.camera = cam
    for f in range(1, FRAMES + 1):
        u = (f - 1) / (FRAMES - 1)
        e = u * u * (3 - 2 * u)
        cam.location = (0.0, -2.0 + 2.5 * u, CAM_Z + 0.4 * e)
        cam.rotation_euler = (math.radians(90 + 4.5 + 7.5 * e), 0.0, math.radians(3.0 - 5.0 * u))
        cam.keyframe_insert("location", frame=f)
        cam.keyframe_insert("rotation_euler", frame=f)


build_sky()
ridge("FarRidge", 560.0, 8.0, 30.0, 3, srgb("#1c1a3a"))
ridge("NearRidge", 300.0, 2.0, 9.0, 8, srgb("#07070f"))
build_water()
build_mist()
LANTERNS = place_lanterns(lantern_mesh(paper_material()))
animate_lanterns(LANTERNS)
build_glow()
build_camera()
if TESTS:
    for f in TESTS:
        sc.frame_set(f)
        sc.render.filepath = OUT + f"/test_{f:04d}.png"
        bpy.ops.render.render(write_still=True)
else:
    bpy.ops.render.render(animation=True)
print("RENDER COMPLETE")
