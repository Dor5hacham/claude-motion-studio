# Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
# SPDX-License-Identifier: MIT

# Builds a 3D zoetrope in Eevee that animates three of the classic motion principles. A stepped
# navy and brass carousel holds 24 sculpted poses on each of three tiers: a coral ball with squash
# and stretch, an amber cube that crouches, hops and flips, and a cyan to violet tower of slabs
# that turns with a stagger. The carousel spins up under warm continuous light, so the poses smear
# into rings. Then the strobe fires: the shutter drops to a sliver, the light turns cool, and
# because the carousel turns exactly one slot per frame every tier comes alive. The camera cranes
# down to the outer tier while the loops play.
# Usage: blender -b -P zoetrope.py -- <out_dir> [test_frame[,test_frame...]]
import bpy, bmesh, sys, math, os
from mathutils import Vector

argv = sys.argv[sys.argv.index("--") + 1:]
OUT = os.path.abspath(argv[0])
TESTS = [int(x) for x in argv[1].split(",")] if len(argv) > 1 else []
FPS, FRAMES, N = 30, 240, 24
STEP = 2 * math.pi / N
SPIN_END, STROBE_F = 72, 84
CORAL, AMBER = (1.0, 0.1, 0.037, 1), (1.0, 0.43, 0.015, 1)
CYAN, VIOLET = (0.024, 0.55, 0.79, 1), (0.19, 0.1, 1.0, 1)

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.render.fps = FPS
sc.frame_start, sc.frame_end = 1, FRAMES
sc.render.resolution_x, sc.render.resolution_y = 1280, 720
engines = [e.identifier for e in sc.render.bl_rna.properties["engine"].enum_items]
sc.render.engine = "BLENDER_EEVEE" if "BLENDER_EEVEE" in engines else "BLENDER_EEVEE_NEXT"
ee = sc.eevee
ee.taa_render_samples = 48
for attr, val in [("use_raytracing", True), ("use_shadows", True), ("use_gtao", True), ("motion_blur_steps", 6)]:
    if hasattr(ee, attr):
        setattr(ee, attr, val)
sc.render.use_motion_blur = True
sc.render.motion_blur_shutter = 1.0
vts = [i.identifier for i in sc.view_settings.bl_rna.properties["view_transform"].enum_items]
sc.view_settings.view_transform = "AgX" if "AgX" in vts else "Standard"
looks = [i.identifier for i in sc.view_settings.bl_rna.properties["look"].enum_items]
if "AgX - Medium High Contrast" in looks:
    sc.view_settings.look = "AgX - Medium High Contrast"
sc.render.image_settings.file_format = "PNG"
sc.render.filepath = OUT + "/f_"


def mat(name, color, rough, metal=0.0, coat=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    p = next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    p.inputs["Base Color"].default_value = color
    p.inputs["Roughness"].default_value = rough
    p.inputs["Metallic"].default_value = metal
    p.inputs["Coat Weight"].default_value = coat
    p.inputs["Coat Roughness"].default_value = 0.05
    return m


def mesh_obj(name, bm, material, parent=None, smooth=True):
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    for poly in me.polygons:
        poly.use_smooth = smooth
    me.materials.append(material)
    ob = bpy.data.objects.new(name, me)
    sc.collection.objects.link(ob)
    ob.parent = parent
    return ob


def disc_bm(radius, height, segs=128, bevel=0.03):
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=segs, radius1=radius, radius2=radius, depth=height)
    bmesh.ops.translate(bm, verts=bm.verts, vec=(0, 0, height / 2))
    bmesh.ops.bevel(bm, geom=[e for e in bm.edges if not e.is_manifold or e.calc_face_angle(0) > 0.5],
                    offset=bevel, segments=3, affect="EDGES")
    return bm


def box_bm(sx, sy, sz, bevel):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    for v in bm.verts:
        v.co = Vector((v.co.x * sx, v.co.y * sy, v.co.z * sz))
    bmesh.ops.bevel(bm, geom=list(bm.edges), offset=bevel, segments=4, affect="EDGES")
    return bm


def smooth(a, b, x):
    u = min(max((x - a) / (b - a), 0.0), 1.0)
    return u * u * (3 - 2 * u)


def ease_io3(u):
    u = min(max(u, 0.0), 1.0)
    return 4 * u ** 3 if u < 0.5 else 1 - (-2 * u + 2) ** 3 / 2


def build_carousel():
    navy = mat("Lacquer", (0.012, 0.011, 0.035, 1), 0.3, coat=0.7)
    brass = mat("Brass", (0.95, 0.66, 0.32, 1), 0.24, metal=1.0)
    root = bpy.data.objects.new("Carousel", None)
    sc.collection.objects.link(root)
    root.rotation_mode = "XYZ"
    tiers = [(3.75, 0.0, 0.28), (2.7, 0.28, 0.5), (1.75, 0.78, 0.5)]
    for i, (r, z0, h) in enumerate(tiers):
        ob = mesh_obj(f"Tier{i}", disc_bm(r, h), navy, root)
        ob.location.z = z0
        rim = bmesh.new()
        bmesh.ops.create_cone(rim, cap_ends=False, segments=128, radius1=r + 0.012, radius2=r + 0.012, depth=0.05)
        ring = mesh_obj(f"Rim{i}", rim, brass, root)
        ring.location.z = z0 + h - 0.07
    spindle = mesh_obj("Spindle", disc_bm(0.16, 1.5, 48, 0.04), brass, root)
    spindle.location.z = 1.28
    cap = bmesh.new()
    bmesh.ops.create_uvsphere(cap, u_segments=48, v_segments=24, radius=0.24)
    knob = mesh_obj("Knob", cap, brass, root)
    knob.location.z = 2.8
    foot = mesh_obj("Foot", disc_bm(1.4, 0.35, 96, 0.05), brass)
    foot.location.z = -0.35
    return root, [z0 + h for r, z0, h in tiers]


def ball_pose(p):
    c, r, hgt = 0.09, 0.19, 1.0
    d = min(p, 1 - p)
    if d < c:
        s = 0.36 * (1 - (d / c) ** 2)
        return r * (1 - s), (1 / math.sqrt(1 - s), 1 - s)
    t = (p - c) / (1 - 2 * c)
    e = 0.26 * abs(1 - 2 * t) ** 1.6
    return r + hgt * 4 * t * (1 - t), (1 / math.sqrt(1 + e), 1 + e)


def cube_pose(p):
    s = 0.3
    crouch = math.sin(math.pi * min(p / 0.2, 1.0)) * 0.24 if p < 0.2 else 0.0
    land = math.sin(math.pi * (p - 0.72) / 0.16) * 0.2 if 0.72 <= p < 0.88 else 0.0
    settle = math.sin(math.pi * (p - 0.88) / 0.12) * -0.06 if p >= 0.88 else 0.0
    sq = 1 - crouch - land - settle
    t = (p - 0.2) / 0.52
    lift = 0.62 * 4 * t * (1 - t) if 0.0 < t < 1.0 else 0.0
    ang = (math.pi / 2) * ease_io3(t) if t < 1.0 else 0.0
    return s / 2 * sq * (math.cos(ang) + math.sin(ang)) + lift, ang, (1 / math.sqrt(sq), sq)


def place(ob, k, radius, z):
    a = k * STEP
    ob.location = (radius * math.cos(a), radius * math.sin(a), z)
    ob.rotation_euler = (0, 0, a)


def build_poses(root, tops):
    ball_m = mat("Ball", CORAL, 0.18, coat=0.6)
    cube_m = mat("Cube", AMBER, 0.32, coat=0.4)
    slab_ms = [mat(f"Slab{j}", tuple(CYAN[c] * (1 - j / 5) + VIOLET[c] * j / 5 for c in range(4)), 0.3, coat=0.5)
               for j in range(6)]
    for k in range(N):
        p = (-k / N) % 1.0
        bb = bmesh.new()
        bmesh.ops.create_uvsphere(bb, u_segments=48, v_segments=24, radius=0.19)
        ball = mesh_obj(f"Ball{k}", bb, ball_m, root)
        z, (sxy, sz) = ball_pose(p)
        place(ball, k, 3.3, tops[0] + z)
        ball.scale = (sxy, sxy, sz)
        cube = mesh_obj(f"Cube{k}", box_bm(0.3, 0.3, 0.3, 0.035), cube_m, root)
        z, ang, (sxy, sz) = cube_pose(p)
        place(cube, k, 2.3, tops[1] + z)
        cube.rotation_euler = (ang, 0, k * STEP)
        cube.scale = (sxy, sxy, sz)
        build_tower(root, tops[2], k, p, slab_ms)


def build_tower(root, top, k, p, slab_ms):
    for j in range(6):
        u = ease_io3((p - j * 0.075) / 0.5)
        slab = mesh_obj(f"Slab{k}_{j}", box_bm(0.2, 0.2, 0.055, 0.018), slab_ms[j], root)
        place(slab, k, 1.4, top + 0.03 + j * 0.078 + 0.035 * math.sin(math.pi * u))
        slab.rotation_euler = (0, 0, k * STEP + (math.pi / 2) * u)


def spin_angle(f):
    w0, w1 = STEP * 0.12, STEP
    ang = 0.0
    for g in range(1, min(f, SPIN_END) + 1):
        ang += w0 + (w1 - w0) * smooth(1, SPIN_END, g)
    return ang + w1 * max(0, f - SPIN_END)


def build_room():
    world = bpy.data.worlds.new("World")
    sc.world = world
    world.use_nodes = True
    world.node_tree.nodes["Background"].inputs[0].default_value = (0.004, 0.004, 0.008, 1)
    table = mat("Table", (0.028, 0.016, 0.011, 1), 0.38)
    nt = table.node_tree
    wave = nt.nodes.new("ShaderNodeTexWave")
    wave.inputs["Scale"].default_value = 0.6
    wave.inputs["Distortion"].default_value = 6.0
    wave.inputs["Detail"].default_value = 4.0
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].color = (0.016, 0.009, 0.006, 1)
    ramp.color_ramp.elements[1].color = (0.05, 0.03, 0.019, 1)
    nt.links.new(wave.outputs["Fac"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED").inputs["Base Color"])
    bpy.ops.mesh.primitive_plane_add(size=80, location=(0, 0, -0.35))
    bpy.context.object.data.materials.append(table)


def add_light(name, kind, color, loc, aim, size):
    ld = bpy.data.lights.new(name, kind)
    ld.color = color
    if kind == "AREA":
        ld.size = size
    else:
        ld.spot_size, ld.spot_blend, ld.shadow_soft_size = math.radians(size), 0.5, 0.45
    ob = bpy.data.objects.new(name, ld)
    sc.collection.objects.link(ob)
    ob.location = loc
    ob.rotation_euler = (Vector(aim) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    return ld


def build_lights():
    bpy.context.preferences.edit.keyframe_new_interpolation_type = "CONSTANT"
    key = add_light("Key", "AREA", (1.0, 0.74, 0.5), (-6.5, -4.5, 7.5), (0, 0, 0.5), 4.0)
    rim = add_light("Rim", "AREA", (1.0, 0.62, 0.36), (4.5, 7.5, 4.5), (0, 0, 0.8), 5.0)
    strobe = add_light("Strobe", "SPOT", (0.86, 0.94, 1.0), (1.2, -3.2, 10.5), (0, 0, 0.6), 40.0)
    edge = add_light("Edge", "AREA", (0.8, 0.9, 1.0), (-6.5, -7.0, 2.2), (0, 0, 0.8), 4.0)
    for f, on in [(1, 0.0), (STROBE_F, 1.0)]:
        for ld, warm, cool in [(key, 1500, 60), (rim, 1300, 0), (strobe, 0, 9000), (edge, 0, 1100)]:
            ld.energy = warm + (cool - warm) * on
            ld.keyframe_insert("energy", frame=f)
        sc.render.motion_blur_shutter = 1.0 - 0.96 * on
        sc.render.keyframe_insert("motion_blur_shutter", frame=f)
    bpy.context.preferences.edit.keyframe_new_interpolation_type = "LINEAR"
    for f, ex in [(STROBE_F - 1, 0.0), (STROBE_F, 1.3), (STROBE_F + 7, 0.0)]:
        sc.view_settings.exposure = ex
        sc.view_settings.keyframe_insert("exposure", frame=f)


def build_camera():
    cd = bpy.data.cameras.new("Cam")
    cd.dof.use_dof = True
    cam = bpy.data.objects.new("Cam", cd)
    sc.collection.objects.link(cam)
    sc.camera = cam
    a0, a1, a2 = Vector((0.6, -10.8, 7.0)), Vector((0.4, -9.9, 6.3)), Vector((4.4, -7.4, 2.5))
    t0, t1, t2 = Vector((0, 0, 0.7)), Vector((0, 0, 0.7)), Vector((0.9, -2.1, 0.9))
    for f in range(1, FRAMES + 1):
        if f <= STROBE_F:
            u = (f - 1) / (STROBE_F - 1)
            p, t, lens, fs = a0.lerp(a1, u), t0, 40.0, 5.6
        else:
            u = ease_io3((f - STROBE_F) / (FRAMES - STROBE_F))
            p, t, lens, fs = a1.lerp(a2, u), t1.lerp(t2, u), 40.0 + 6.0 * u, 5.6 - 2.4 * u
        cam.location = p
        cam.rotation_euler = (t - p).to_track_quat("-Z", "Y").to_euler()
        cd.lens, cd.dof.aperture_fstop, cd.dof.focus_distance = lens, fs, (t - p).length
        cam.keyframe_insert("location", frame=f)
        cam.keyframe_insert("rotation_euler", frame=f)
        for path in ("lens", "dof.aperture_fstop", "dof.focus_distance"):
            cd.keyframe_insert(path, frame=f)


bpy.context.preferences.edit.keyframe_new_interpolation_type = "LINEAR"
root, tops = build_carousel()
build_poses(root, tops)
for f in range(1, FRAMES + 1):
    root.rotation_euler = (0, 0, spin_angle(f))
    root.keyframe_insert("rotation_euler", frame=f)
build_room()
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
