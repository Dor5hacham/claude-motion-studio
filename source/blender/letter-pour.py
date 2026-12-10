# Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
# SPDX-License-Identifier: MIT

# Builds a letter pour in Eevee. Six sets of the bevelled letters M, O, T, I, O, N in the studio
# palette fall as a tumbling stream into a glass jar and settle as Bullet rigid bodies (convex
# hulls against the jar's exact mesh). The jar rocks back once for anticipation, tips over on its
# bottom edge as a kinematic body, then lifts on its lip, shakes the rest out and settles, so the
# letters spill across a cream paper cyc. The glass is a Fresnel mix of transparent and glossy
# shaders with transparent shadows; the camera trucks to follow the spill.
# Usage: blender -b -P letter-pour.py -- <out_dir> [test_frame[,test_frame...] | bake]
import bpy, bmesh, sys, math, random, time, os
from mathutils import Vector, Matrix
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "common"))
import fonts

argv = sys.argv[sys.argv.index("--") + 1:]
OUT = os.path.abspath(argv[0])
ARG = argv[1] if len(argv) > 1 else ""
BAKE_ONLY = ARG == "bake"
TESTS = [int(x) for x in ARG.split(",")] if ARG and not BAKE_ONLY else []
FPS, FRAMES = 30, 240
JR, JH, WALL = 0.82, 1.95, 0.06
SETS, ROCK_F, TIP_F, TIP_LEN, LIFT_F = 6, 104, 122, 22, 160
PALETTE = [(1.0, 0.1, 0.037, 1), (1.0, 0.43, 0.015, 1), (0.024, 0.55, 0.79, 1),
           (0.19, 0.1, 1.0, 1), (0.9, 0.86, 0.79, 1), (0.012, 0.011, 0.04, 1)]
random.seed(5)

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.render.fps = FPS
sc.frame_start, sc.frame_end = 1, FRAMES
sc.render.resolution_x, sc.render.resolution_y = 1280, 720
engines = [e.identifier for e in sc.render.bl_rna.properties["engine"].enum_items]
sc.render.engine = "BLENDER_EEVEE" if "BLENDER_EEVEE" in engines else "BLENDER_EEVEE_NEXT"
ee = sc.eevee
ee.taa_render_samples = 80
for attr, val in [("use_raytracing", True), ("use_shadows", True), ("use_gtao", True)]:
    if hasattr(ee, attr):
        setattr(ee, attr, val)
if hasattr(ee, "ray_tracing_options"):
    ee.ray_tracing_options.resolution_scale = "1"
sc.render.use_motion_blur = True
sc.render.motion_blur_shutter = 0.5
vts = [i.identifier for i in sc.view_settings.bl_rna.properties["view_transform"].enum_items]
sc.view_settings.view_transform = "Khronos PBR Neutral" if "Khronos PBR Neutral" in vts else "AgX"
sc.render.image_settings.file_format = "PNG"
sc.render.filepath = OUT + "/f_"


def mat(name, color, rough, coat=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    p = next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    p.inputs["Base Color"].default_value = color
    p.inputs["Roughness"].default_value = rough
    p.inputs["Coat Weight"].default_value = coat
    p.inputs["Coat Roughness"].default_value = 0.08
    return m, p


def link(name, data):
    ob = bpy.data.objects.new(name, data)
    sc.collection.objects.link(ob)
    return ob


def build_stage():
    world = bpy.data.worlds.new("World")
    sc.world = world
    world.use_nodes = True
    world.node_tree.nodes["Background"].inputs[0].default_value = (0.62, 0.6, 0.57, 1)
    world.node_tree.nodes["Background"].inputs[1].default_value = 0.35
    bm = bmesh.new()
    prof = [(-14.0, 0.0)] + [(8.0 + 4.0 * math.sin(a * math.pi / 32), 4.0 - 4.0 * math.cos(a * math.pi / 32))
                             for a in range(17)] + [(12.0, 14.0)]
    rows = []
    for x in (-30.0, 30.0):
        rows.append([bm.verts.new((x, y, z)) for y, z in prof])
    for i in range(len(prof) - 1):
        bm.faces.new([rows[0][i], rows[1][i], rows[1][i + 1], rows[0][i + 1]])
    me = bpy.data.meshes.new("Cyc")
    bm.to_mesh(me)
    bm.free()
    for poly in me.polygons:
        poly.use_smooth = True
    cm, cp = mat("Paper", (0.8, 0.74, 0.65, 1), 0.7)
    cp.inputs["Emission Color"].default_value = (0.8, 0.74, 0.65, 1)
    cp.inputs["Emission Strength"].default_value = 0.12
    me.materials.append(cm)
    return link("Cyc", me)


def glass_material():
    m = bpy.data.materials.new("Glass")
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.remove(next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED"))
    clear = nt.nodes.new("ShaderNodeBsdfTransparent")
    clear.inputs["Color"].default_value = (0.93, 0.98, 0.96, 1)
    gloss = nt.nodes.new("ShaderNodeBsdfGlossy")
    gloss.inputs["Roughness"].default_value = 0.03
    gloss.inputs["Color"].default_value = (0.9, 0.95, 0.94, 1)
    lw = nt.nodes.new("ShaderNodeLayerWeight")
    lw.inputs["Blend"].default_value = 0.5
    pw = nt.nodes.new("ShaderNodeMath")
    pw.operation, pw.inputs[1].default_value = "POWER", 3.0
    fr = nt.nodes.new("ShaderNodeMath")
    fr.operation = "MULTIPLY_ADD"
    fr.inputs[1].default_value, fr.inputs[2].default_value = 0.8, 0.03
    nt.links.new(lw.outputs["Facing"], pw.inputs[0])
    nt.links.new(pw.outputs[0], fr.inputs[0])
    mix = nt.nodes.new("ShaderNodeMixShader")
    nt.links.new(fr.outputs[0], mix.inputs[0])
    nt.links.new(clear.outputs[0], mix.inputs[1])
    nt.links.new(gloss.outputs[0], mix.inputs[2])
    nt.links.new(mix.outputs[0], next(n for n in nt.nodes if n.type == "OUTPUT_MATERIAL").inputs["Surface"])
    m.surface_render_method = "BLENDED"
    m.use_transparency_overlap = True
    if hasattr(m, "use_transparent_shadow"):
        m.use_transparent_shadow = True
    return m


def build_jar():
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=96, radius1=JR, radius2=JR, depth=JH)
    bmesh.ops.translate(bm, verts=bm.verts, vec=(0, 0, JH / 2))
    top = [f for f in bm.faces if f.calc_center_median().z > JH - 1e-4]
    bmesh.ops.delete(bm, geom=top, context="FACES_ONLY")
    bot = [e for e in bm.edges if e.verts[0].co.z < 1e-4 and e.verts[1].co.z < 1e-4 and len(e.link_faces) == 2
           and abs(e.link_faces[0].normal.z) != abs(e.link_faces[1].normal.z)]
    bmesh.ops.bevel(bm, geom=bot, offset=0.16, segments=6, affect="EDGES")
    me = bpy.data.meshes.new("Jar")
    bm.to_mesh(me)
    bm.free()
    for poly in me.polygons:
        poly.use_smooth = True
    gm = glass_material()
    me.materials.append(gm)
    jar = link("Jar", me)
    sol = jar.modifiers.new("Solidify", "SOLIDIFY")
    sol.thickness, sol.offset, sol.use_even_offset = WALL, 1.0, True
    return jar


def letter_meshes():
    font = fonts.blender_font("bold")
    out = {}
    for ch in "MOTIN":
        cu = bpy.data.curves.new("L_" + ch, "FONT")
        cu.body, cu.font, cu.size = ch, font, 0.95
        cu.extrude, cu.bevel_depth, cu.bevel_resolution = 0.075, 0.03, 3
        cu.align_x, cu.align_y = "CENTER", "CENTER"
        ob = link("tmp_" + ch, cu)
        dg = bpy.context.evaluated_depsgraph_get()
        me = bpy.data.meshes.new_from_object(ob.evaluated_get(dg))
        bpy.data.objects.remove(ob)
        lo = Vector([min(v.co[i] for v in me.vertices) for i in range(3)])
        hi = Vector([max(v.co[i] for v in me.vertices) for i in range(3)])
        me.transform(Matrix.Translation(-(lo + hi) / 2))
        for poly in me.polygons:
            poly.use_smooth = True
        out[ch] = me
    return out


def build_letters():
    meshes = letter_meshes()
    mats = [mat(f"Letter{i}", c, 0.3, coat=0.5)[0] for i, c in enumerate(PALETTE)]
    letters = []
    for i in range(SETS * 6):
        ch = "MOTION"[i % 6]
        me = meshes[ch].copy()
        me.materials.append(mats[(i * 7 + i // 6) % len(mats)])
        ob = link(f"{ch}{i}", me)
        a = i * 2.4
        ob.location = (0.32 * math.cos(a), 0.32 * math.sin(a), JH + 1.4 + i * 0.5)
        ob.rotation_euler = (random.uniform(0, math.tau), random.uniform(0, math.tau), random.uniform(0, math.tau))
        letters.append(ob)
    return letters


def add_rb(ob, kind, shape, friction, bounce):
    bpy.ops.object.select_all(action="DESELECT")
    ob.select_set(True)
    bpy.context.view_layer.objects.active = ob
    bpy.ops.rigidbody.object_add(type=kind)
    rb = ob.rigid_body
    rb.collision_shape, rb.friction, rb.restitution = shape, friction, bounce
    rb.use_margin, rb.collision_margin = True, 0.008
    return rb


def rot_about(px, a):
    p = Vector((px, 0, 0))
    return Matrix.Translation(p) @ Matrix.Rotation(a, 4, "Y") @ Matrix.Translation(-p)


def lift_angle(f):
    if f < LIFT_F:
        return 0.0
    if f < LIFT_F + 22:
        u = (f - LIFT_F) / 22
        return math.radians(30.0) * u * u * (3 - 2 * u)
    if f < LIFT_F + 40:
        return math.radians(30.0 + 5.0 * math.sin(2 * math.pi * 2 * (f - LIFT_F - 22) / 18))
    if f < LIFT_F + 50:
        return math.radians(30.0)
    u = min((f - LIFT_F - 50) / 20, 1.0)
    return math.radians(30.0) * (1 - u * u * (3 - 2 * u))


def jar_matrix(f):
    edge = JR + WALL
    if ROCK_F <= f < ROCK_F + 16:
        return rot_about(-edge, -math.radians(5.0) * math.sin(math.pi * (f - ROCK_F) / 16))
    if f < TIP_F:
        return Matrix()
    u = min((f - TIP_F) / TIP_LEN, 1.0)
    v = (f - TIP_F - TIP_LEN) / 10
    a = math.radians(90.0) * u * u - (math.radians(7.0) * math.sin(math.pi * v) if 0 < v < 1 else 0.0)
    return rot_about(edge + JH, lift_angle(f)) @ rot_about(edge, a)


def build_physics(cyc, jar, letters):
    bpy.ops.rigidbody.world_add()
    rbw = sc.rigidbody_world
    rbw.time_scale, rbw.substeps_per_frame, rbw.solver_iterations = 1.35, 60, 30
    rbw.point_cache.frame_start, rbw.point_cache.frame_end = 1, FRAMES
    add_rb(cyc, "PASSIVE", "MESH", 0.9, 0.1)
    jr = add_rb(jar, "PASSIVE", "MESH", 0.35, 0.15)
    jr.kinematic, jr.mesh_source = True, "FINAL"
    for f in range(1, FRAMES + 1):
        jar.matrix_world = jar_matrix(f)
        jar.keyframe_insert("location", frame=f)
        jar.keyframe_insert("rotation_euler", frame=f)
    for ob in letters:
        rb = add_rb(ob, "ACTIVE", "CONVEX_HULL", 0.75, 0.2)
        rb.mass, rb.linear_damping, rb.angular_damping = 0.3, 0.15, 0.2
    t0 = time.time()
    bpy.ops.ptcache.bake_all(bake=True)
    print(f"Bake done in {time.time() - t0:.1f}s")


def build_lights():
    for name, e, col, loc, size in [("Key", 1700, (1.0, 0.93, 0.85), (-5.5, -6.0, 7.5), 5.0),
                                    ("Rim", 1500, (1.0, 0.95, 0.9), (4.0, 7.0, 5.0), 4.0),
                                    ("Fill", 450, (0.85, 0.9, 1.0), (9.0, -4.0, 2.5), 6.0)]:
        ld = bpy.data.lights.new(name, "AREA")
        ld.energy, ld.color, ld.size = e, col, size
        ob = link(name, ld)
        ob.location = loc
        ob.rotation_euler = (Vector((0.6, 0, 1.0)) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()


def build_camera():
    cd = bpy.data.cameras.new("Cam")
    cd.lens = 50
    cd.dof.use_dof, cd.dof.aperture_fstop = True, 4.0
    cam = link("Cam", cd)
    sc.camera = cam
    a0, a1 = Vector((-1.7, -7.4, 3.3)), Vector((2.6, -8.9, 2.9))
    t0, t1 = Vector((0.05, 0, 1.15)), Vector((2.9, 0, 0.6))
    for f in range(1, FRAMES + 1):
        u = min(max((f - 95) / (FRAMES - 95), 0.0), 1.0)
        u = u * u * (3 - 2 * u)
        p, t = a0.lerp(a1, u), t0.lerp(t1, u)
        cam.location = p
        cam.rotation_euler = (t - p).to_track_quat("-Z", "Y").to_euler()
        cd.dof.focus_distance = (t - p).length
        cam.keyframe_insert("location", frame=f)
        cam.keyframe_insert("rotation_euler", frame=f)
        cd.keyframe_insert("dof.focus_distance", frame=f)


cyc = build_stage()
jar = build_jar()
letters = build_letters()
build_physics(cyc, jar, letters)
if BAKE_ONLY:
    for f in range(0, FRAMES + 1, 20):
        sc.frame_set(max(f, 1))
        ps = [ob.matrix_world.translation for ob in letters]
        print(f"frame {f}: x {min(q.x for q in ps):.2f} to {max(q.x for q in ps):.2f}, y {min(q.y for q in ps):.2f} to "
              f"{max(q.y for q in ps):.2f}, z {min(q.z for q in ps):.2f} to {max(q.z for q in ps):.2f}")
    sys.exit(0)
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
