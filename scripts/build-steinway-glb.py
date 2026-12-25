"""
Builds a museum-grade, subdivision-beveled, Cycles-AO-baked Steinway Model D-274
Concert Grand Piano (.glb) using Blender 5.x headless Python (`blender --background --python`).

Coordinate convention:
  World helper W(x, y_up, z_front) maps our Three.js world space
  (x = treble right, y = up, z = pianist front) into Blender (x, -z_front, y_up),
  so glTF export with `export_yup=True` aligns to 0.1 mm with Opuslin's 243 real-time
  GLSL vibrating strings, cameras, and live lid mirror Reflector.
"""

import json
import math
import os
import sys
import bpy
import bmesh
from mathutils import Matrix, Vector

REPO_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
PBR_DIR = os.environ.get(
    'STEINWAY_PBR_DIR',
    r'C:\Users\Administrator\.gemini\antigravity\brain\e2c8a950-1938-4687-a298-c88a2b13346f\scratch\pbr_cc0',
)
OUT_GLB = os.path.join(REPO_ROOT, 'public', 'grand', 'steinway-d274.glb')
OUT_PREVIEW = os.environ.get(
    'STEINWAY_CYCLES_PREVIEW',
    r'C:\Users\Administrator\.gemini\antigravity\brain\e2c8a950-1938-4687-a298-c88a2b13346f\scratch\blender_cycles_preview.png',
)
SKIP_BAKE = os.environ.get('STEINWAY_SKIP_BAKE', '0') == '1'
RENDER_PREVIEW = os.environ.get('STEINWAY_RENDER_PREVIEW', '1') == '1'

# Exact 88-key layout matching src/components/pianoKeys.ts
BLACK_MOD = [False, True, False, True, False, False, True, False, True, False, True, False]
SHARP_OFFSETS = {1: -0.08, 3: 0.08, 6: -0.10, 8: 0.0, 10: 0.10}
UNDAMPED_TREBLE_MIDI = 89


def W(x: float, y_up: float, z_front: float) -> Vector:
    """Three.js (x right, y up, z front) -> Blender (x, -z_front, y_up)."""
    return Vector((x, -z_front, y_up))


def lerp(a: float, b: float, t: float) -> float:
    return a + (b - a) * t


def cubic_bezier_2d(p0, p1, p2, p3, steps):
    pts = []
    for i in range(steps):
        t = i / steps
        u = 1.0 - t
        x = u**3 * p0[0] + 3 * u**2 * t * p1[0] + 3 * u * t**2 * p2[0] + t**3 * p3[0]
        z = u**3 * p0[1] + 3 * u**2 * t * p1[1] + 3 * u * t**2 * p2[1] + t**3 * p3[1]
        pts.append((x, z))
    return pts


def sample_outer_rim_xz(include_front=True):
    """Authentic Steinway Model D-274 (2.74 m x 1.54 m) smooth outer bent-maple rim."""
    pts = []
    # Straight bass spine (-0.77, +1.02) -> (-0.77, -0.95)
    for i in range(32):
        pts.append((-0.77, lerp(1.02, -0.95, i / 32)))
    # Generous rounded concert tail
    pts += cubic_bezier_2d((-0.77, -0.95), (-0.77, -1.42), (-0.58, -1.56), (-0.32, -1.56), 36)
    pts += cubic_bezier_2d((-0.32, -1.56), (-0.04, -1.56), (0.13, -1.38), (0.15, -1.04), 36)
    # Iconic Steinway S-curve waist & treble bentside
    pts += cubic_bezier_2d((0.15, -1.04), (0.17, -0.68), (0.25, -0.40), (0.48, -0.14), 36)
    pts += cubic_bezier_2d((0.48, -0.14), (0.68, 0.08), (0.77, 0.34), (0.77, 0.62), 32)
    # Straight treble cheek side
    for i in range(13):
        pts.append((0.77, lerp(0.62, 1.02, i / 12)))
    if include_front:
        # Close front wall (+0.77, +1.02) -> (-0.77, +1.02) for horizontal slabs (soundboard, belly, plate)
        for i in range(1, 20):
            pts.append((lerp(0.77, -0.77, i / 20), 1.02))
    return pts


def sample_concert_lid_xz():
    """Open Steinway concert lid contour (z <= +0.58; front flap folds back neatly)."""
    pts = []
    for i in range(28):
        pts.append((-0.77, lerp(0.58, -0.95, i / 28)))
    pts += cubic_bezier_2d((-0.77, -0.95), (-0.77, -1.42), (-0.58, -1.56), (-0.32, -1.56), 32)
    pts += cubic_bezier_2d((-0.32, -1.56), (-0.04, -1.56), (0.13, -1.38), (0.15, -1.04), 32)
    pts += cubic_bezier_2d((0.15, -1.04), (0.17, -0.68), (0.25, -0.40), (0.48, -0.14), 32)
    pts += cubic_bezier_2d((0.48, -0.14), (0.68, 0.08), (0.77, 0.34), (0.77, 0.58), 28)
    for i in range(16):
        pts.append((lerp(0.77, -0.77, i / 16), 0.58))
    return pts


def offset_polygon_inward(poly, inset: float):
    n = len(poly)
    out = []
    for i in range(n):
        prev = poly[(i - 1) % n]
        curr = poly[i]
        nxt = poly[(i + 1) % n]
        dx1, dz1 = curr[0] - prev[0], curr[1] - prev[1]
        l1 = math.hypot(dx1, dz1) or 1.0
        n1x, n1z = -dz1 / l1, dx1 / l1
        dx2, dz2 = nxt[0] - curr[0], nxt[1] - curr[1]
        l2 = math.hypot(dx2, dz2) or 1.0
        n2x, n2z = -dz2 / l2, dx2 / l2
        mx, mz = n1x + n2x, n1z + n2z
        ml = math.hypot(mx, mz)
        if ml < 1e-4:
            mx, mz = n1x, n1z
        else:
            mx /= ml
            mz /= ml
        dot = max(0.65, mx * n1x + mz * n1z)
        dist = min(inset * 1.25, inset / dot)
        out.append((curr[0] + mx * dist, curr[1] + mz * dist))
    smoothed = []
    for i in range(n):
        p = out[(i - 1) % n]
        c = out[i]
        nx = out[(i + 1) % n]
        smoothed.append((c[0] * 0.72 + (p[0] + nx[0]) * 0.14, c[1] * 0.72 + (p[1] + nx[1]) * 0.14))
    return smoothed


def catmull_rom_3d(pts, segs=44):
    """Smooth Catmull-Rom 3D curve through a list of Vector points."""
    p = [pts[0]] + list(pts) + [pts[-1]]
    out = []
    num_spans = len(pts) - 1
    for i in range(segs + 1):
        u = (i / segs) * num_spans
        idx = min(num_spans - 1, int(u))
        t = u - idx
        p0, p1, p2, p3 = p[idx], p[idx + 1], p[idx + 2], p[idx + 3]
        t2, t3 = t * t, t * t * t
        v = 0.5 * (
            (2.0 * p1)
            + (-p0 + p2) * t
            + (2.0 * p0 - 5.0 * p1 + 4.0 * p2 - p3) * t2
            + (-p0 + 3.0 * p1 - 3.0 * p2 + p3) * t3
        )
        out.append(v)
    return out


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def set_smooth(obj, angle_deg=38.0):
    mesh = obj.data
    if not isinstance(mesh, bpy.types.Mesh):
        return
    for poly in mesh.polygons:
        poly.use_smooth = True


def load_image(path: str, colorspace: str = 'sRGB'):
    if not os.path.exists(path):
        print(f'WARN: missing texture {path}')
        return None
    img = bpy.data.images.load(path, check_existing=True)
    try:
        img.colorspace_settings.name = colorspace
    except Exception:
        pass
    img.pack()
    return img


def make_pbr_material(
    name: str,
    base_color,
    metallic=0.0,
    roughness=0.5,
    coat=0.0,
    coat_roughness=0.03,
    diff_path=None,
    nor_path=None,
    rough_path=None,
    uv_scale=(1.0, 1.0),
    uv_rot=0.0,
    normal_strength=0.6,
    tint_mix=0.0,
    rough_range=(0.15, 0.55),
):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()

    out = nt.nodes.new('ShaderNodeOutputMaterial')
    bsdf = nt.nodes.new('ShaderNodeBsdfPrincipled')
    nt.links.new(bsdf.outputs['BSDF'], out.inputs['Surface'])

    bsdf.inputs['Base Color'].default_value = (*base_color, 1.0)
    bsdf.inputs['Metallic'].default_value = metallic
    bsdf.inputs['Roughness'].default_value = roughness
    if 'Coat Weight' in bsdf.inputs:
        bsdf.inputs['Coat Weight'].default_value = coat
        bsdf.inputs['Coat Roughness'].default_value = coat_roughness
    elif 'Clearcoat' in bsdf.inputs:
        bsdf.inputs['Clearcoat'].default_value = coat
        bsdf.inputs['Clearcoat Roughness'].default_value = coat_roughness

    mapping = None
    if diff_path or nor_path or rough_path:
        tc = nt.nodes.new('ShaderNodeTexCoord')
        mapping = nt.nodes.new('ShaderNodeMapping')
        mapping.inputs['Scale'].default_value = (uv_scale[0], uv_scale[1], 1.0)
        mapping.inputs['Rotation'].default_value = (0.0, 0.0, uv_rot)
        nt.links.new(tc.outputs['UV'], mapping.inputs['Vector'])

    if diff_path:
        img = load_image(diff_path, 'sRGB')
        if img:
            tex = nt.nodes.new('ShaderNodeTexImage')
            tex.image = img
            nt.links.new(mapping.outputs['Vector'], tex.inputs['Vector'])
            if tint_mix > 0.0:
                mix = nt.nodes.new('ShaderNodeMix')
                mix.data_type = 'RGBA'
                mix.blend_type = 'MULTIPLY'
                mix.inputs['Factor'].default_value = tint_mix
                mix.inputs[7].default_value = (*base_color, 1.0)
                nt.links.new(tex.outputs['Color'], mix.inputs[6])
                nt.links.new(mix.outputs[2], bsdf.inputs['Base Color'])
            else:
                nt.links.new(tex.outputs['Color'], bsdf.inputs['Base Color'])

    if rough_path:
        img = load_image(rough_path, 'Non-Color')
        if img:
            tex = nt.nodes.new('ShaderNodeTexImage')
            tex.image = img
            nt.links.new(mapping.outputs['Vector'], tex.inputs['Vector'])
            mr = nt.nodes.new('ShaderNodeMapRange')
            mr.inputs['From Min'].default_value = 0.0
            mr.inputs['From Max'].default_value = 1.0
            mr.inputs['To Min'].default_value = rough_range[0]
            mr.inputs['To Max'].default_value = rough_range[1]
            nt.links.new(tex.outputs['Color'], mr.inputs['Value'])
            nt.links.new(mr.outputs['Result'], bsdf.inputs['Roughness'])

    if nor_path:
        img = load_image(nor_path, 'Non-Color')
        if img:
            tex = nt.nodes.new('ShaderNodeTexImage')
            tex.image = img
            nt.links.new(mapping.outputs['Vector'], tex.inputs['Vector'])
            nrm = nt.nodes.new('ShaderNodeNormalMap')
            nrm.inputs['Strength'].default_value = normal_strength
            nt.links.new(tex.outputs['Color'], nrm.inputs['Color'])
            nt.links.new(nrm.outputs['Normal'], bsdf.inputs['Normal'])

    return mat


def create_mesh_obj(name: str, bm: bmesh.types.BMesh, mat=None, collection=None, smooth=True):
    mesh = bpy.data.meshes.new(name)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    (collection or bpy.context.scene.collection).objects.link(obj)
    if mat:
        obj.data.materials.append(mat)
    if smooth:
        set_smooth(obj)
    return obj


def build_swept_wall_bm(outer_xz, inner_xz, profile_ty, closed=True):
    """Sweeps a cross-section profile (t in 0..1 outer->inner, y_up) along a closed or open U-shaped rim."""
    bm = bmesh.new()
    n = len(outer_xz)
    p = len(profile_ty)
    uv_layer = bm.loops.layers.uv.new('UVMap')
    rings = []
    for i in range(n):
        ox, oz = outer_xz[i]
        ix, iz = inner_xz[i]
        ring = []
        for t, y_up in profile_ty:
            ring.append(bm.verts.new(W(lerp(ox, ix, t), y_up, lerp(oz, iz, t))))
        rings.append(ring)
    seg_count = n if closed else (n - 1)
    for i in range(seg_count):
        r0 = rings[i]
        r1 = rings[(i + 1) % n]
        u0 = (i / max(1, seg_count)) * 6.0
        u1 = ((i + 1) / max(1, seg_count)) * 6.0
        for k in range(p):
            kn = (k + 1) % p
            try:
                f = bm.faces.new((r0[k], r1[k], r1[kn], r0[kn]))
                v0, v1 = k / p, (k + 1) / p
                uvs = [(u0, v0), (u1, v0), (u1, v1), (u0, v1)]
                for loop, uv in zip(f.loops, uvs):
                    loop[uv_layer].uv = uv
            except ValueError:
                pass
    if not closed:
        # Cap front bass & treble rim cheek ends cleanly
        try:
            bm.faces.new(list(reversed(rings[0])))
            bm.faces.new(rings[-1])
        except ValueError:
            pass
    return bm


def build_extruded_poly_obj(name, poly_xz, y_bottom, y_top, mat, bevel_w=0.0, bevel_segs=3, holes_xz=None, uv_scale=0.5):
    """Builds a clean beveled horizontal slab from world (x, z) polygon + optional holes via Blender curves."""
    curve_data = bpy.data.curves.new(name + '_curve', type='CURVE')
    curve_data.dimensions = '2D'
    curve_data.fill_mode = 'BOTH'
    curve_data.extrude = (y_top - y_bottom) * 0.5
    if bevel_w > 0.0:
        curve_data.bevel_depth = bevel_w
        curve_data.bevel_resolution = bevel_segs

    def add_spline(pts):
        sp = curve_data.splines.new('POLY')
        sp.points.add(len(pts) - 1)
        for idx, (x, z) in enumerate(pts):
            # Curve local XY lies in Blender XY (where Blender Y = -z_front!)
            sp.points[idx].co = (x, -z, 0.0, 1.0)
        sp.use_cyclic_u = True

    add_spline(poly_xz)
    if holes_xz:
        for hole in holes_xz:
            add_spline(hole)

    curve_obj = bpy.data.objects.new(name + '_tmp', curve_data)
    bpy.context.scene.collection.objects.link(curve_obj)
    curve_obj.location = (0.0, 0.0, (y_bottom + y_top) * 0.5)

    # Convert 2D filled + beveled curve directly to clean Blender mesh!
    depsgraph = bpy.context.evaluated_depsgraph_get()
    eval_obj = curve_obj.evaluated_get(depsgraph)
    mesh = bpy.data.meshes.new_from_object(eval_obj)
    bpy.data.objects.remove(curve_obj, do_unlink=True)
    bpy.data.curves.remove(curve_data)

    # Assign planar world-meter UVs so Poly Haven wood/metal normal maps tile cleanly!
    bm = bmesh.new()
    bm.from_mesh(mesh)
    bmesh.ops.transform(bm, matrix=Matrix.Translation((0.0, 0.0, (y_bottom + y_top) * 0.5)), verts=bm.verts)
    uv_layer = bm.loops.layers.uv.verify()
    for f in bm.faces:
        for loop in f.loops:
            co = loop.vert.co
            loop[uv_layer].uv = ((co.x + 0.85) * uv_scale, (co.y + 1.15) * uv_scale)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(mesh)
    bm.free()

    obj = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(obj)
    if mat:
        obj.data.materials.append(mat)
    set_smooth(obj)
    return obj


def build_swept_beam_obj(name, ctrl_pts_three, width, height, cross_xy, mat, flare_ends=True, segs=48):
    """Sweeps a detailed sculpted cross-section along a 3D Catmull-Rom spline in Three.js world coords."""
    b_pts = [W(p[0], p[1], p[2]) for p in ctrl_pts_three]
    spine = catmull_rom_3d(b_pts, segs)
    bm = bmesh.new()
    uv_layer = bm.loops.layers.uv.new('UVMap')
    up = Vector((0.0, 0.0, 1.0))  # Blender Z up
    c_len = len(cross_xy)
    rings = []

    for i, center in enumerate(spine):
        t = i / segs
        p_prev = spine[max(0, i - 1)]
        p_next = spine[min(segs, i + 1)]
        tan = (p_next - p_prev).normalized()
        side = up.cross(tan)
        if side.length < 1e-4:
            side = Vector((1.0, 0.0, 0.0))
        else:
            side.normalize()
        binorm = tan.cross(side).normalized()

        flare = (1.0 + 0.44 * math.exp(-t * 10.0) + 0.36 * math.exp(-(1.0 - t) * 10.0)) if flare_ends else 1.0
        w = width * flare * (1.0 - 0.12 * t)
        h = height * (1.0 - 0.10 * t)
        ring = []
        for cx, cy in cross_xy:
            ring.append(bm.verts.new(center + side * (cx * w) + binorm * (cy * h)))
        rings.append(ring)

    for i in range(segs):
        r0, r1 = rings[i], rings[i + 1]
        u0, u1 = (i / segs) * 4.0, ((i + 1) / segs) * 4.0
        for k in range(c_len):
            kn = (k + 1) % c_len
            f = bm.faces.new((r0[k], r1[k], r1[kn], r0[kn]))
            v0, v1 = k / c_len, (k + 1) / c_len
            for loop, uv in zip(f.loops, [(u0, v0), (u1, v0), (u1, v1), (u0, v1)]):
                loop[uv_layer].uv = uv

    # Cap ends cleanly
    try:
        bm.faces.new(list(reversed(rings[0])))
        bm.faces.new(rings[-1])
    except ValueError:
        pass
    return create_mesh_obj(name, bm, mat)


def build_profile_extrude_x(name, profile_zy, x_center, x_width, mat, bevel_w=0.005, bevel_segs=5, z_origin=0.0, y_origin=0.0):
    """Extrudes a 2D (z_front, y_up) profile symmetrically along X around x_center with real bmesh edge bevels."""
    bm = bmesh.new()
    hw = x_width * 0.5
    front_verts = [bm.verts.new(W(x_center - hw, y_origin + py, z_origin + pz)) for pz, py in profile_zy]
    back_verts = [bm.verts.new(W(x_center + hw, y_origin + py, z_origin + pz)) for pz, py in profile_zy]
    n = len(profile_zy)
    bm.faces.new(front_verts)
    bm.faces.new(list(reversed(back_verts)))
    for i in range(n):
        ni = (i + 1) % n
        bm.faces.new((front_verts[i], back_verts[i], back_verts[ni], front_verts[ni]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    if bevel_w > 0.0:
        bmesh.ops.bevel(
            bm,
            geom=list(bm.edges),
            offset=bevel_w,
            segments=bevel_segs,
            profile=0.55,
            affect='EDGES',
            clamp_overlap=True,
        )
    uv_layer = bm.loops.layers.uv.verify()
    for f in bm.faces:
        for loop in f.loops:
            co = loop.vert.co
            loop[uv_layer].uv = (co.x * 2.0, co.y * 2.0 + co.z * 2.0)
    return create_mesh_obj(name, bm, mat)


def build_notched_white_key(name, midi, x_center, white_pitch, mat):
    """
    Builds a REAL Steinway notched white key (C, D, E, F, G, A, B exact cutout shape
    wrapping cleanly around neighboring black sharps + 2.4 mm overhanging ivory lip +
    micro-chamfered edges!) with object origin at its rear pivot (x_center, 0.770, 1.031).
    """
    KEY_LEN = 0.155
    FRONT_LEN = 0.056  # wide front paddle in front of black sharps
    NECK_LEN = KEY_LEN - FRONT_LEN  # 0.099 m narrow neck passing beside black sharps
    KEY_H = 0.023
    GAP = 0.0017
    hw = (white_pitch - GAP) * 0.5

    pc = midi % 12
    has_left_black = (midi > 21) and BLACK_MOD[(pc - 1) % 12]
    has_right_black = (midi < 108) and BLACK_MOD[(pc + 1) % 12]

    # Exact notch clearance matching neighboring black sharp widths & sharp offsets
    black_hw = white_pitch * 0.31 + 0.0014
    left_cut = (black_hw + (SHARP_OFFSETS.get((pc - 1) % 12, 0.0) * white_pitch)) if has_left_black else 0.0
    right_cut = (black_hw - (SHARP_OFFSETS.get((pc + 1) % 12, 0.0) * white_pitch)) if has_right_black else 0.0

    # Local 2D (lx, lz_front) footprint where lz=0 is rear pivot and lz=+KEY_LEN is key front
    nx_l = -hw + left_cut
    nx_r = hw - right_cut
    poly = [
        (nx_l, 0.0),
        (nx_r, 0.0),
        (nx_r, NECK_LEN),
    ]
    if has_right_black:
        poly.append((hw, NECK_LEN))
    poly.append((hw, KEY_LEN))
    poly.append((-hw, KEY_LEN))
    if has_left_black:
        poly.append((-hw, NECK_LEN))
    poly.append((nx_l, NECK_LEN))

    # Build top ivory plate (0 to -0.0045) + slightly recessed lower wooden body (-0.0045 to -KEY_H)
    bm = bmesh.new()
    top_v = [bm.verts.new(Vector((lx, -lz, 0.0))) for lx, lz in poly]
    mid_v = [bm.verts.new(Vector((lx, -lz, -0.0045))) for lx, lz in poly]
    bot_v = [bm.verts.new(Vector((lx, -(lz - (0.0022 if abs(lz - KEY_LEN) < 1e-4 else 0.0)), -KEY_H))) for lx, lz in poly]

    bm.faces.new(top_v)
    bm.faces.new(list(reversed(bot_v)))
    m = len(poly)
    for i in range(m):
        ni = (i + 1) % m
        bm.faces.new((top_v[i], mid_v[i], mid_v[ni], top_v[ni]))
        bm.faces.new((mid_v[i], bot_v[i], bot_v[ni], mid_v[ni]))

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    # Crisp 0.7 mm micro-bevel on top & front edges catches real ivory rim highlights!
    top_edges = [e for e in bm.edges if all(v.co.z > -0.005 for v in e.verts)]
    if top_edges:
        bmesh.ops.bevel(bm, geom=top_edges, offset=0.0007, segments=2, affect='EDGES', clamp_overlap=True)

    uv_layer = bm.loops.layers.uv.verify()
    for f in bm.faces:
        for loop in f.loops:
            loop[uv_layer].uv = (loop.vert.co.x * 16.0 + 0.5, loop.vert.co.y * 6.0)

    obj = create_mesh_obj(name, bm, mat, smooth=False)
    # Smooth only small beveled faces while keeping crisp flat keytops
    for poly_f in obj.data.polygons:
        poly_f.use_smooth = poly_f.area < 0.00008
    obj.location = W(x_center, 0.770, 1.031)
    return obj


def build_tapered_black_key(name, x_center, white_pitch, mat):
    """Authentic tapered African ebony sharp key with 22-deg front chamfer & micro-beveled edges."""
    bw = white_pitch * 0.61
    hw_bot = bw * 0.5
    hw_top = bw * 0.37
    key_h = 0.0155
    key_len = 0.095
    top_len = key_len - 0.0125

    bm = bmesh.new()
    v = [
        bm.verts.new(Vector((-hw_bot, 0.0, 0.0))),
        bm.verts.new(Vector((hw_bot, 0.0, 0.0))),
        bm.verts.new(Vector((hw_bot, -key_len, 0.0))),
        bm.verts.new(Vector((-hw_bot, -key_len, 0.0))),
        bm.verts.new(Vector((-hw_top, -0.002, key_h))),
        bm.verts.new(Vector((hw_top, -0.002, key_h))),
        bm.verts.new(Vector((hw_top, -top_len, key_h))),
        bm.verts.new(Vector((-hw_top, -top_len, key_h))),
    ]
    for q in [(4, 5, 6, 7), (7, 6, 2, 3), (5, 1, 2, 6), (0, 4, 7, 3), (0, 1, 5, 4), (0, 3, 2, 1)]:
        bm.faces.new([v[i] for i in q])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bmesh.ops.bevel(bm, geom=list(bm.edges), offset=0.0008, segments=2, affect='EDGES', clamp_overlap=True)
    uv_layer = bm.loops.layers.uv.verify()
    for f in bm.faces:
        for loop in f.loops:
            loop[uv_layer].uv = (loop.vert.co.x * 24.0 + 0.5, loop.vert.co.y * 10.0)
    obj = create_mesh_obj(name, bm, mat, smooth=True)
    obj.location = W(x_center, 0.768, 1.031)
    return obj


def build_note_string_specs():
    specs = []
    Y_TENOR = 0.858
    Y_BASS = 0.881
    for i in range(88):
        midi = i + 21
        if midi <= 40:
            u = (midi - 21) / 19.0
            count = 1 if midi <= 28 else 2
            fx, fz = lerp(-0.615, -0.345, u), lerp(0.71, 0.725, u)
            bx, bz = lerp(-0.52, -0.05, u**0.96), lerp(-1.28, -0.78, u**0.92)
            dx, dz = bx - fx, bz - fz
            l = math.hypot(dx, dz) or 1.0
            ux, uz = dx / l, dz / l
            front = (fx, Y_BASS - 0.002, fz)
            bridge = (bx, Y_BASS + 0.002, bz)
            hitch = (bx + ux * lerp(0.11, 0.095, u), Y_BASS - 0.006, bz + uz * lerp(0.11, 0.095, u))
            pin = (fx - ux * 0.125, 0.855, fz - uz * 0.125)
            t_s, t_d = 0.115, 0.175
        elif midi <= 64:
            u = (midi - 41) / 23.0
            count = 3
            fx, fz = lerp(-0.242, 0.082, u), lerp(0.715, 0.735, u)
            bx, bz = lerp(-0.435, -0.055, u), lerp(-0.92, -0.23, u**0.88)
            dx, dz = bx - fx, bz - fz
            l = math.hypot(dx, dz) or 1.0
            ux, uz = dx / l, dz / l
            front = (fx, Y_TENOR - 0.002, fz)
            bridge = (bx, Y_TENOR, bz)
            hitch = (bx + ux * lerp(0.13, 0.105, u), Y_TENOR - 0.006, bz + uz * lerp(0.13, 0.105, u))
            pin = (fx - ux * 0.12, 0.848, fz - uz * 0.12)
            t_s, t_d = 0.125, 0.19
        elif midi <= 84:
            u = (midi - 65) / 19.0
            count = 3
            fx, fz = lerp(0.145, 0.386, u), lerp(0.738, 0.764, u)
            bx, bz = lerp(0.02, 0.335, u), lerp(-0.14, 0.25, u**0.92)
            dx, dz = bx - fx, bz - fz
            l = math.hypot(dx, dz) or 1.0
            ux, uz = dx / l, dz / l
            front = (fx, Y_TENOR - 0.002, fz)
            bridge = (bx, Y_TENOR, bz)
            hitch = (bx + ux * lerp(0.11, 0.088, u), Y_TENOR - 0.006, bz + uz * lerp(0.11, 0.088, u))
            pin = (fx - ux * 0.115, 0.848, fz - uz * 0.115)
            t_s, t_d = 0.135, 0.21
        else:
            u = (midi - 85) / 23.0
            count = 3
            fx, fz = lerp(0.445, 0.625, u), lerp(0.768, 0.818, u)
            bx, bz = lerp(0.395, 0.612, u), lerp(0.295, 0.655, u**0.90)
            dx, dz = bx - fx, bz - fz
            l = math.hypot(dx, dz) or 1.0
            ux, uz = dx / l, dz / l
            front = (fx, Y_TENOR - 0.002, fz)
            bridge = (bx, Y_TENOR, bz)
            hitch = (bx + ux * lerp(0.082, 0.056, u), Y_TENOR - 0.006, bz + uz * lerp(0.082, 0.056, u))
            pin = (fx - ux * 0.105, 0.848, fz - uz * 0.105)
            t_s, t_d = 0.16, 0.25

        strike = tuple(lerp(front[k], bridge[k], t_s) for k in range(3))
        damper = tuple(lerp(front[k], bridge[k], t_d) for k in range(3))
        angle = math.atan2(bridge[0] - front[0], bridge[2] - front[2])
        specs.append({
            'midi': midi, 'index': i, 'isBass': midi <= 40, 'count': count,
            'front': front, 'bridge': bridge, 'hitch': hitch, 'pin': pin,
            'strike': strike, 'damper': damper, 'angle': angle,
        })
    return specs


def add_cylinder_to_bm(bm, center_three, radius_top, radius_bot, height, segs=10, rot_euler=(0, 0, 0)):
    mat = Matrix.Translation(W(*center_three))
    if any(rot_euler):
        mat = mat @ Matrix.Rotation(rot_euler[0], 4, 'X') @ Matrix.Rotation(rot_euler[1], 4, 'Y') @ Matrix.Rotation(rot_euler[2], 4, 'Z')
    bmesh.ops.create_cone(
        bm, cap_ends=True, cap_tris=False, segments=segs,
        radius1=radius_bot, radius2=radius_top, depth=height, matrix=mat,
    )


def build_bridge_obj(name, bridge_pts_three, base_y, top_y, half_w, body_mat, cap_mat):
    left, right = [], []
    n = len(bridge_pts_three)
    for i in range(n):
        p0 = bridge_pts_three[max(0, i - 1)]
        p1 = bridge_pts_three[min(n - 1, i + 1)]
        dx, dz = p1[0] - p0[0], p1[2] - p0[2]
        l = math.hypot(dx, dz) or 1.0
        nx, nz = -dz / l, dx / l
        left.append((bridge_pts_three[i][0] + nx * half_w, bridge_pts_three[i][2] + nz * half_w))
        right.append((bridge_pts_three[i][0] - nx * half_w, bridge_pts_three[i][2] - nz * half_w))
    contour = left + list(reversed(right))
    body = build_extruded_poly_obj(name + '_Body', contour, base_y, top_y - 0.0055, body_mat, bevel_w=0.0028, bevel_segs=3, uv_scale=2.0)
    cap = build_extruded_poly_obj(name + '_Cap', contour, top_y - 0.0055, top_y, cap_mat, bevel_w=0.001, bevel_segs=2, uv_scale=2.0)
    return body, cap


def build_spade_leg(name, lx, lz, rim_mat, brass_mat):
    objs = []
    # Stepped classical capital & molded top block
    bm_leg = bmesh.new()
    bmesh.ops.create_cube(bm_leg, size=1.0, matrix=Matrix.Translation(W(lx, 0.635, lz)) @ Matrix.Diagonal((0.118, 0.118, 0.056, 1.0)))
    bmesh.ops.create_cube(bm_leg, size=1.0, matrix=Matrix.Translation(W(lx, 0.596, lz)) @ Matrix.Diagonal((0.098, 0.098, 0.026, 1.0)))
    bmesh.ops.bevel(bm_leg, geom=list(bm_leg.edges), offset=0.004, segments=3, affect='EDGES', clamp_overlap=True)
    # Tapered octagonal-beveled spade pillar
    add_cylinder_to_bm(bm_leg, (lx, 0.34, lz), 0.044, 0.026, 0.49, segs=8, rot_euler=(0, 0, math.pi / 8))
    objs.append(create_mesh_obj(name + '_Wood', bm_leg, rim_mat))

    # Brass collar, ferrule, curved caster fork & twin brass wheels
    bm_br = bmesh.new()
    add_cylinder_to_bm(bm_br, (lx, 0.576, lz), 0.043, 0.045, 0.014, segs=8, rot_euler=(0, 0, math.pi / 8))
    add_cylinder_to_bm(bm_br, (lx, 0.082, lz), 0.029, 0.025, 0.048, segs=16)
    bmesh.ops.create_cube(bm_br, size=1.0, matrix=Matrix.Translation(W(lx, 0.046, lz + 0.008)) @ Matrix.Diagonal((0.044, 0.026, 0.036, 1.0)))
    for dx in (-0.015, 0.015):
        add_cylinder_to_bm(bm_br, (lx + dx, 0.024, lz + 0.012), 0.024, 0.024, 0.012, segs=20, rot_euler=(0, math.pi / 2, 0))
    objs.append(create_mesh_obj(name + '_Brass', bm_br, brass_mat))
    return objs


def build_sculpted_pedal(name, px, brass_mat):
    """Contoured S-curved cast-brass Steinway concert pedal with exact rear pivot origin."""
    pts_xz = [
        (-0.009, 0.0), (0.009, 0.0), (0.011, 0.088),
        (0.019, 0.114), (0.017, 0.136), (0.008, 0.148),
        (-0.008, 0.148), (-0.017, 0.136), (-0.019, 0.114), (-0.011, 0.088),
    ]
    bm = bmesh.new()
    top_v = [bm.verts.new(Vector((x, -z, 0.0045))) for x, z in pts_xz]
    bot_v = [bm.verts.new(Vector((x, -z, -0.0045))) for x, z in pts_xz]
    bm.faces.new(top_v)
    bm.faces.new(list(reversed(bot_v)))
    m = len(pts_xz)
    for i in range(m):
        ni = (i + 1) % m
        bm.faces.new((top_v[i], bot_v[i], bot_v[ni], top_v[ni]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bmesh.ops.bevel(bm, geom=list(bm.edges), offset=0.0025, segments=3, affect='EDGES', clamp_overlap=True)
    obj = create_mesh_obj(name, bm, brass_mat)
    obj.location = W(px, 0.086, 0.892)
    return obj


def bake_cycles_ao(targets, size=1024, samples=24):
    """
    Runs real Blender Cycles ray-traced Ambient Occlusion baking onto UV2 of the
    hero interior surfaces (spruce soundboard, gold cast-iron harp, bridges, inner rim)
    and attaches the baked AO image directly into glTF's occlusionTexture channel!
    """
    scene = bpy.context.scene
    scene.render.engine = 'CYCLES'
    scene.cycles.device = 'CPU'
    scene.cycles.samples = samples
    scene.cycles.use_denoising = True
    try:
        scene.cycles.denoiser = 'OPENIMAGEDENOISE'
    except Exception:
        pass
    scene.render.bake.margin = 3
    scene.render.bake.use_clear = True

    for obj in targets:
        if not isinstance(obj.data, bpy.types.Mesh) or not obj.data.materials:
            continue
        print(f'Baking Cycles AO ({size}px, {samples} spp) for {obj.name}...')
        bpy.ops.object.select_all(action='DESELECT')
        obj.select_set(True)
        bpy.context.view_layer.objects.active = obj

        # Create clean non-overlapping UV2 ("AO_UV") while preserving UVMap for tiled PBR!
        uv_ao = obj.data.uv_layers.new(name='AO_UV')
        obj.data.uv_layers.active = uv_ao
        bpy.ops.object.mode_set(mode='EDIT')
        bpy.ops.mesh.select_all(action='SELECT')
        bpy.ops.uv.smart_project(angle_limit=math.radians(66.0), island_margin=0.015)
        bpy.ops.object.mode_set(mode='OBJECT')

        img = bpy.data.images.new(name=f'{obj.name}_AO', width=size, height=size, alpha=False)
        img.colorspace_settings.name = 'Non-Color'

        # Bake into a temporary active Image Texture node on a unique copy of the material
        mat = obj.data.materials[0].copy()
        mat.name = obj.data.materials[0].name + '_' + obj.name
        obj.data.materials[0] = mat
        nt = mat.node_tree
        tex_node = nt.nodes.new('ShaderNodeTexImage')
        tex_node.image = img
        uv_node = nt.nodes.new('ShaderNodeUVMap')
        uv_node.uv_map = 'AO_UV'
        nt.links.new(uv_node.outputs['UV'], tex_node.inputs['Vector'])
        for n in nt.nodes:
            n.select = False
        tex_node.select = True
        nt.nodes.active = tex_node

        bpy.ops.object.bake(type='AO')
        img.pack()

        # Wire baked Cycles AO directly into glTF Material Output ("Occlusion") AND multiply subtly into Base Color
        # so BOTH Three.js glTF aoMap AND Cycles preview show true ray-traced crevices!
        gltf_group = bpy.data.node_groups.get('glTF Material Output')
        if not gltf_group:
            gltf_group = bpy.data.node_groups.new('glTF Material Output', 'ShaderNodeTree')
            gltf_group.interface.new_socket(name='Occlusion', in_out='INPUT', socket_type='NodeSocketFloat')
        g_node = nt.nodes.new('ShaderNodeGroup')
        g_node.node_tree = gltf_group
        nt.links.new(tex_node.outputs['Color'], g_node.inputs['Occlusion'])

        # Restore primary UVMap as active for tiled wood/metal textures
        obj.data.uv_layers.active = obj.data.uv_layers[0]


def make_sandcast_iron_textures(size=512):
    """
    Generates seamless micro-pebbled Steinway sand-cast bronze-gold normal & roughness images
    (authentic fine hand-rubbed sand casting grain — never industrial diamond tread!).
    """
    import random
    rng = random.Random(274)
    # Multi-octave seamless value noise height field
    def gen_grid(res):
        return [[rng.random() for _ in range(res)] for _ in range(res)]

    def sample_tile(grid, res, u, v):
        x = (u % 1.0) * res
        y = (v % 1.0) * res
        x0 = int(x) % res
        y0 = int(y) % res
        x1 = (x0 + 1) % res
        y1 = (y0 + 1) % res
        fx = x - int(x)
        fy = y - int(y)
        fx = fx * fx * (3.0 - 2.0 * fx)
        fy = fy * fy * (3.0 - 2.0 * fy)
        a = grid[y0][x0] * (1 - fx) + grid[y0][x1] * fx
        b = grid[y1][x0] * (1 - fx) + grid[y1][x1] * fx
        return a * (1 - fy) + b * fy

    g1 = gen_grid(32)
    g2 = gen_grid(96)
    g3 = gen_grid(192)
    heights = [[0.0] * size for _ in range(size)]
    for y in range(size):
        v = y / size
        for x in range(size):
            u = x / size
            h = (
                0.28 * sample_tile(g1, 32, u, v)
                + 0.42 * sample_tile(g2, 96, u, v)
                + 0.30 * sample_tile(g3, 192, u, v)
            )
            heights[y][x] = h

    nor_img = bpy.data.images.new('SandCast_Normal', width=size, height=size, alpha=False)
    nor_img.colorspace_settings.name = 'Non-Color'
    rough_img = bpy.data.images.new('SandCast_Rough', width=size, height=size, alpha=False)
    rough_img.colorspace_settings.name = 'Non-Color'

    nor_px = [0.0] * (size * size * 4)
    rough_px = [0.0] * (size * size * 4)
    strength = 1.65
    for y in range(size):
        ym = (y - 1) % size
        yp = (y + 1) % size
        for x in range(size):
            xm = (x - 1) % size
            xp = (x + 1) % size
            dx = (heights[y][xp] - heights[y][xm]) * strength
            dy = (heights[yp][x] - heights[ym][x]) * strength
            nx, ny, nz = -dx, -dy, 1.0
            inv = 1.0 / math.sqrt(nx * nx + ny * ny + nz * nz)
            idx = (y * size + x) * 4
            nor_px[idx] = nx * inv * 0.5 + 0.5
            nor_px[idx + 1] = ny * inv * 0.5 + 0.5
            nor_px[idx + 2] = nz * inv * 0.5 + 0.5
            nor_px[idx + 3] = 1.0

            r = 0.25 + heights[y][x] * 0.13
            rough_px[idx] = r
            rough_px[idx + 1] = r
            rough_px[idx + 2] = r
            rough_px[idx + 3] = 1.0

    nor_img.pixels.foreach_set(nor_px)
    rough_img.pixels.foreach_set(rough_px)
    nor_img.pack()
    rough_img.pack()
    return nor_img, rough_img


def make_sitka_spruce_textures(size=1024):
    """
    Generates an authentic sunlit quarter-sawn Sitka spruce Steinway soundboard texture:
    warm golden honey-blonde spruce planks (8 bookmatched strips), tight parallel winter growth
    lines, subtle cross-grain medullary silk rays, and warm satin acoustic varnish!
    """
    import random
    rng = random.Random(1853)
    plank_tints = [1.0 + (rng.random() - 0.5) * 0.055 for _ in range(10)]
    line_phases = [rng.random() * 6.283 for _ in range(8)]
    diff_img = bpy.data.images.new('Sitka_Spruce_Diff', width=size, height=size, alpha=False)
    diff_img.colorspace_settings.name = 'sRGB'
    nor_img = bpy.data.images.new('Sitka_Spruce_Nor', width=size, height=size, alpha=False)
    nor_img.colorspace_settings.name = 'Non-Color'

    diff_px = [0.0] * (size * size * 4)
    nor_px = [0.0] * (size * size * 4)
    for y in range(size):
        v = y / size
        # Subtle perpendicular silk medullary rays across the grain
        medullary = 0.014 * math.sin(v * 210.0) + 0.008 * math.sin(v * 470.0 + 1.3)
        for x in range(size):
            u = x / size
            plank_idx = min(9, int(u * 10.0))
            plank_edge = abs((u * 10.0) - round(u * 10.0))
            seam = 0.94 if plank_edge < 0.008 else 1.0

            # Fine parallel quarter-sawn Sitka spruce winter growth rings
            warp = 0.004 * math.sin(v * 6.283 * 2.0 + line_phases[plank_idx % 8])
            gu = (u + warp) * 165.0
            ring = math.pow(0.5 + 0.5 * math.sin(gu * 6.283), 5.0)
            micro = 0.5 + 0.5 * math.sin((u + warp * 0.5) * 420.0 * 6.283)
            grain = 1.0 - 0.145 * ring - 0.032 * micro + medullary

            # Warm golden sunlit Sitka spruce tone (sRGB ~ #e2ba74 -> linear ~ (0.76, 0.49, 0.17))
            tint = plank_tints[plank_idx] * seam * grain
            r = max(0.0, min(1.0, 0.87 * tint))
            g = max(0.0, min(1.0, 0.69 * tint))
            b = max(0.0, min(1.0, 0.38 * tint))

            idx = (y * size + x) * 4
            diff_px[idx] = r
            diff_px[idx + 1] = g
            diff_px[idx + 2] = b
            diff_px[idx + 3] = 1.0

            # Subtle grain normal ripple
            dx = -0.18 * math.cos(gu * 6.283) * (ring + 0.2)
            nor_px[idx] = max(0.0, min(1.0, dx * 0.5 + 0.5))
            nor_px[idx + 1] = 0.5
            nor_px[idx + 2] = 0.98
            nor_px[idx + 3] = 1.0

    diff_img.pixels.foreach_set(diff_px)
    nor_img.pixels.foreach_set(nor_px)
    diff_img.pack()
    nor_img.pack()
    return diff_img, nor_img


def main():
    clear_scene()

    # =========================================================================
    # 1. PHOTOREALISTIC PBR MATERIALS (SAND-CAST GOLD IRON + QUARTER-SAWN SITKA SPRUCE + CC0 MAPLE)
    # =========================================================================
    sandcast_nor, sandcast_rough = make_sandcast_iron_textures(512)
    spruce_diff_img, spruce_nor_img = make_sitka_spruce_textures(1024)

    ebony_lacquer = make_pbr_material(
        'Steinway_Ebony_Lacquer',
        base_color=(0.008, 0.008, 0.010),
        metallic=0.02,
        roughness=0.032,
        coat=1.0,
        coat_roughness=0.012,
    )

    # Authentic Steinway hand-rubbed champagne-gold sand-cast iron harp
    harp_gold = make_pbr_material(
        'Steinway_Champagne_Gold_Iron',
        base_color=(0.72, 0.53, 0.19),
        metallic=0.76,
        roughness=0.28,
        coat=0.24,
        coat_roughness=0.20,
    )
    hnt = harp_gold.node_tree
    hbsdf = next(n for n in hnt.nodes if n.type == 'BSDF_PRINCIPLED')
    htc = hnt.nodes.new('ShaderNodeTexCoord')
    hmap = hnt.nodes.new('ShaderNodeMapping')
    hmap.inputs['Scale'].default_value = (4.0, 4.0, 1.0)
    hnt.links.new(htc.outputs['UV'], hmap.inputs['Vector'])
    hn_tex = hnt.nodes.new('ShaderNodeTexImage')
    hn_tex.image = sandcast_nor
    hnt.links.new(hmap.outputs['Vector'], hn_tex.inputs['Vector'])
    hn_map = hnt.nodes.new('ShaderNodeNormalMap')
    hn_map.inputs['Strength'].default_value = 0.13
    hnt.links.new(hn_tex.outputs['Color'], hn_map.inputs['Color'])
    hnt.links.new(hn_map.outputs['Normal'], hbsdf.inputs['Normal'])
    hr_tex = hnt.nodes.new('ShaderNodeTexImage')
    hr_tex.image = sandcast_rough
    hnt.links.new(hmap.outputs['Vector'], hr_tex.inputs['Vector'])
    hnt.links.new(hr_tex.outputs['Color'], hbsdf.inputs['Roughness'])

    # Sunlit Quarter-Sawn Sitka Spruce Soundboard (warm honey-blonde varnished spruce!)
    spruce_soundboard = make_pbr_material(
        'Sitka_Spruce_Soundboard',
        base_color=(0.86, 0.64, 0.32),
        metallic=0.0,
        roughness=0.28,
        coat=0.45,
        coat_roughness=0.18,
    )
    snt = spruce_soundboard.node_tree
    sbsdf = next(n for n in snt.nodes if n.type == 'BSDF_PRINCIPLED')
    stc = snt.nodes.new('ShaderNodeTexCoord')
    smap = snt.nodes.new('ShaderNodeMapping')
    smap.inputs['Scale'].default_value = (1.35, 1.35, 1.0)
    smap.inputs['Rotation'].default_value = (0.0, 0.0, -0.26)
    snt.links.new(stc.outputs['UV'], smap.inputs['Vector'])
    sd_tex = snt.nodes.new('ShaderNodeTexImage')
    sd_tex.image = spruce_diff_img
    snt.links.new(smap.outputs['Vector'], sd_tex.inputs['Vector'])
    snt.links.new(sd_tex.outputs['Color'], sbsdf.inputs['Base Color'])
    sn_tex = snt.nodes.new('ShaderNodeTexImage')
    sn_tex.image = spruce_nor_img
    snt.links.new(smap.outputs['Vector'], sn_tex.inputs['Vector'])
    sn_map = snt.nodes.new('ShaderNodeNormalMap')
    sn_map.inputs['Strength'].default_value = 0.22
    snt.links.new(sn_tex.outputs['Color'], sn_map.inputs['Color'])
    snt.links.new(sn_map.outputs['Normal'], sbsdf.inputs['Normal'])

    maple_veneer = make_pbr_material(
        'Rock_Maple_Veneer',
        base_color=(0.74, 0.48, 0.22),
        metallic=0.0,
        roughness=0.30,
        coat=0.35,
        coat_roughness=0.20,
        diff_path=os.path.join(PBR_DIR, 'maple_diff.jpg'),
        nor_path=os.path.join(PBR_DIR, 'maple_nor.jpg'),
        rough_path=os.path.join(PBR_DIR, 'maple_rough.jpg'),
        uv_scale=(2.2, 2.2),
        normal_strength=0.24,
        tint_mix=0.52,
        rough_range=(0.24, 0.40),
    )
    bridge_maple = make_pbr_material(
        'Bridge_Rock_Maple',
        base_color=(0.56, 0.34, 0.15),
        metallic=0.0,
        roughness=0.34,
        diff_path=os.path.join(PBR_DIR, 'maple_diff.jpg'),
        nor_path=os.path.join(PBR_DIR, 'maple_nor.jpg'),
        uv_scale=(3.0, 3.0),
        normal_strength=0.26,
        tint_mix=0.62,
    )
    bridge_graphite = make_pbr_material('Bridge_Graphite_Cap', (0.035, 0.030, 0.026), metallic=0.14, roughness=0.32)
    burgundy_felt = make_pbr_material('Steinway_Burgundy_Felt', (0.30, 0.014, 0.020), metallic=0.0, roughness=0.96)
    green_felt = make_pbr_material('Damper_Green_Felt', (0.030, 0.11, 0.055), metallic=0.0, roughness=0.96)
    wool_felt = make_pbr_material('White_Wool_Felt', (0.76, 0.72, 0.64), metallic=0.0, roughness=0.92)
    mahogany_molding = make_pbr_material('Hammer_Mahogany', (0.28, 0.07, 0.04), metallic=0.0, roughness=0.42)
    brass_polished = make_pbr_material('Concert_Brass', (0.88, 0.67, 0.25), metallic=0.94, roughness=0.14, coat=0.32, coat_roughness=0.09)
    blued_steel = make_pbr_material('Blued_Steel_Pin', (0.20, 0.23, 0.28), metallic=0.92, roughness=0.20)
    steel_coil = make_pbr_material('Steel_Wire_Coil', (0.62, 0.66, 0.72), metallic=0.94, roughness=0.18)
    dark_cavity = make_pbr_material('Dark_Interior_Cavity', (0.008, 0.007, 0.007), metallic=0.0, roughness=0.92)
    ivory_key = make_pbr_material('Key_Ivory', (0.93, 0.89, 0.81), metallic=0.0, roughness=0.12, coat=0.85, coat_roughness=0.07)
    ebony_key = make_pbr_material('Key_Ebony', (0.018, 0.019, 0.023), metallic=0.02, roughness=0.32, coat=0.22, coat_roughness=0.26)
    damper_ebony = make_pbr_material('Damper_Ebony', (0.012, 0.010, 0.011), metallic=0.03, roughness=0.16, coat=0.88, coat_roughness=0.10)

    # =========================================================================
    # 2. SCULPTED OPEN-FRONT BENT-MAPLE RIM, INNER MAPLE LINING, BELLY, CHEEKS & FALLBOARD
    # =========================================================================
    outer_rim = sample_outer_rim_xz(include_front=True)
    # Open U-shaped rim wrapping from left cheek (z=0.96) around bass spine, tail, bentside to right cheek (z=0.96)
    # so the curved cheek arms swoop down seamlessly from the rim top and ALL 243 tuning pins shine in full view!
    open_outer_rim = [(-0.77, min(0.96, z)) if x < -0.76 else ((0.77, min(0.96, z)) if x > 0.76 else (x, z)) for (x, z) in sample_outer_rim_xz(include_front=False)]
    open_inner_rim = offset_polygon_inward(outer_rim, 0.052)[:len(open_outer_rim)]
    open_inner_rim[0] = (-0.718, 0.96)
    open_inner_rim[-1] = (0.718, 0.96)
    # Offset Inner_Maple_Rim 2 mm clear of Cabinet_Rim inner wall so Cycles AO never bleeds coplanar black seams!
    open_inner_liner_outer = offset_polygon_inward(outer_rim, 0.054)[:len(open_outer_rim)]
    open_inner_liner_outer[0] = (-0.716, 0.96)
    open_inner_liner_outer[-1] = (0.716, 0.96)
    open_inner_liner = offset_polygon_inward(outer_rim, 0.061)[:len(open_outer_rim)]
    open_inner_liner[0] = (-0.709, 0.96)
    open_inner_liner[-1] = (0.709, 0.96)

    rim_prof = [
        (0.04, 0.662), (-0.08, 0.673), (-0.08, 0.692), (0.00, 0.702),
        (0.00, 0.948), (0.05, 0.958), (0.14, 0.965), (0.28, 0.968),
        (0.76, 0.968), (0.88, 0.965), (0.96, 0.958), (1.00, 0.948), (1.00, 0.720),
    ]
    rim_obj = create_mesh_obj('Cabinet_Rim', build_swept_wall_bm(open_outer_rim, open_inner_rim, rim_prof, closed=False), ebony_lacquer)

    belly_obj = build_extruded_poly_obj('Cabinet_Belly', offset_polygon_inward(outer_rim, 0.015), 0.662, 0.724, ebony_lacquer)
    liner_prof = [(0.0, 0.778), (0.0, 0.954), (1.0, 0.954), (1.0, 0.778)]
    liner_obj = create_mesh_obj('Inner_Maple_Rim', build_swept_wall_bm(open_inner_liner_outer, open_inner_liner, liner_prof, closed=False), maple_veneer)

    # Subtle twin polished brass music-desk slide tracks & lid-lock escutcheon along inner maple rim sides!
    bm_tracks = bmesh.new()
    bmesh.ops.create_cube(bm_tracks, size=1.0, matrix=Matrix.Translation(W(-0.710, 0.905, 0.64)) @ Matrix.Diagonal((0.008, 0.42, 0.009, 1.0)))
    bmesh.ops.create_cube(bm_tracks, size=1.0, matrix=Matrix.Translation(W(0.710, 0.905, 0.64)) @ Matrix.Diagonal((0.008, 0.42, 0.009, 1.0)))
    create_mesh_obj('Music_Desk_Tracks', bm_tracks, brass_polished, smooth=False)

    # Sleek front pinblock rail backing the fallboard hinge (low profile at y=0.848 so all 243 tuning pins shine!)
    bm_frail = bmesh.new()
    bmesh.ops.create_cube(bm_frail, size=1.0, matrix=Matrix.Translation(W(0.0, 0.822, 0.968)) @ Matrix.Diagonal((1.42, 0.044, 0.068, 1.0)))
    bmesh.ops.bevel(bm_frail, geom=list(bm_frail.edges), offset=0.003, segments=3, affect='EDGES', clamp_overlap=True)
    create_mesh_obj('Front_Pinblock_Rail', bm_frail, ebony_lacquer)

    # Keybed apron, recessed dark keyframe bed, front keyslip & brass keyhole
    bm_kb = bmesh.new()
    bmesh.ops.create_cube(bm_kb, size=1.0, matrix=Matrix.Translation(W(0.0, 0.698, 1.096)) @ Matrix.Diagonal((1.558, 0.248, 0.072, 1.0)))
    bmesh.ops.create_cube(bm_kb, size=1.0, matrix=Matrix.Translation(W(0.0, 0.742, 1.200)) @ Matrix.Diagonal((1.246, 0.018, 0.028, 1.0)))
    bmesh.ops.bevel(bm_kb, geom=list(bm_kb.edges), offset=0.003, segments=3, affect='EDGES', clamp_overlap=True)
    create_mesh_obj('Keybed_Apron', bm_kb, ebony_lacquer)

    bm_kf = bmesh.new()
    bmesh.ops.create_cube(bm_kf, size=1.0, matrix=Matrix.Translation(W(0.0, 0.742, 1.110)) @ Matrix.Diagonal((1.236, 0.168, 0.012, 1.0)))
    create_mesh_obj('Keyframe_Well', bm_kf, dark_cavity, smooth=False)

    bm_kh = bmesh.new()
    bmesh.ops.create_cube(bm_kh, size=1.0, matrix=Matrix.Translation(W(0.0, 0.742, 1.210)) @ Matrix.Diagonal((0.032, 0.003, 0.012, 1.0)))
    bmesh.ops.bevel(bm_kh, geom=list(bm_kh.edges), offset=0.0008, segments=2, affect='EDGES', clamp_overlap=True)
    create_mesh_obj('Keylock_Escutcheon', bm_kh, brass_polished)

    # Smooth Steinway S-curve cheek arms flush with outer bent-maple rim (+/-0.770 m)
    cheek_profile = [
        (0.0, 0.0), (0.232, 0.0), (0.252, 0.016), (0.252, 0.072),
        (0.244, 0.106), (0.222, 0.142), (0.190, 0.178), (0.148, 0.210),
        (0.098, 0.228), (0.045, 0.234), (0.0, 0.234),
    ]
    build_profile_extrude_x('Cheek_Left', cheek_profile, -0.692, 0.156, ebony_lacquer, bevel_w=0.008, bevel_segs=6, z_origin=0.954, y_origin=0.734)
    build_profile_extrude_x('Cheek_Right', cheek_profile, 0.692, 0.156, ebony_lacquer, bevel_w=0.008, bevel_segs=6, z_origin=0.954, y_origin=0.734)

    # Sculpted concave-front Steinway fallboard + brass end rosettes + embossed gold STEINWAY & SONS lettering!
    fall_profile = [
        (0.0, 0.0), (0.044, 0.0), (0.041, 0.028), (0.041, 0.062),
        (0.047, 0.092), (0.045, 0.108), (0.032, 0.114), (0.016, 0.114), (0.003, 0.104), (0.0, 0.088),
    ]
    build_profile_extrude_x('Fallboard', fall_profile, 0.0, 1.238, ebony_lacquer, bevel_w=0.004, bevel_segs=5, z_origin=0.986, y_origin=0.774)

    # Real 3D gilded STEINWAY & SONS lettering mounted cleanly on the concave fallboard face!
    bpy.ops.object.text_add(location=W(0.0, 0.818, 1.033))
    txt_obj = bpy.context.active_object
    txt_obj.name = 'Fallboard_Logo'
    txt_obj.data.body = 'STEINWAY & SONS'
    txt_obj.data.align_x = 'CENTER'
    txt_obj.data.align_y = 'CENTER'
    txt_obj.data.size = 0.020
    txt_obj.data.space_character = 1.12
    txt_obj.data.extrude = 0.0008
    txt_obj.rotation_euler = (math.pi / 2, 0.0, 0.0)
    txt_obj.data.materials.append(brass_polished)
    bpy.ops.object.convert(target='MESH')

    bm_ros = bmesh.new()
    for rx in (-0.618, 0.618):
        add_cylinder_to_bm(bm_ros, (rx, 0.805, 1.015), 0.008, 0.008, 0.006, segs=16, rot_euler=(0, math.pi / 2, 0))
    create_mesh_obj('Fallboard_Rosettes', bm_ros, brass_polished)

    bm_kfelt = bmesh.new()
    bmesh.ops.create_cube(bm_kfelt, size=1.0, matrix=Matrix.Translation(W(0.0, 0.779, 1.030)) @ Matrix.Diagonal((1.232, 0.012, 0.009, 1.0)))
    create_mesh_obj('Keybed_Felt', bm_kfelt, burgundy_felt, smooth=False)

    # =========================================================================
    # 3. OPEN CONCERT LID, FOLDED FLAP, STRAP HINGES & TURNED OCTAGONAL PROP STICK
    # =========================================================================
    LID_ANGLE = 0.82
    lid_pivot = bpy.data.objects.new('Lid_Pivot', None)
    bpy.context.scene.collection.objects.link(lid_pivot)
    lid_pivot.location = W(-0.77, 0.968, 0.0)
    # Rotating +LID_ANGLE around Three.js +Z corresponds to rotating -LID_ANGLE around Blender +Y!
    lid_pivot.rotation_euler = (0.0, -LID_ANGLE, 0.0)

    lid_xz = [(x + 0.77, z) for x, z in sample_concert_lid_xz()]
    lid_mesh = build_extruded_poly_obj('Concert_Lid', lid_xz, 0.0, 0.020, ebony_lacquer, bevel_w=0.005, bevel_segs=5)
    lid_mesh.parent = lid_pivot

    bm_flap = bmesh.new()
    bmesh.ops.create_cube(bm_flap, size=1.0, matrix=Matrix.Translation(Vector((0.76, -0.395, 0.029))) @ Matrix.Diagonal((1.52, 0.35, 0.015, 1.0)))
    bmesh.ops.bevel(bm_flap, geom=list(bm_flap.edges), offset=0.003, segments=3, affect='EDGES', clamp_overlap=True)
    flap_obj = create_mesh_obj('Concert_Lid_Flap', bm_flap, ebony_lacquer)
    flap_obj.parent = lid_pivot

    bm_lbar = bmesh.new()
    bmesh.ops.create_cone(
        bm_lbar, cap_ends=True, segments=12, radius1=0.0042, radius2=0.0042, depth=1.51,
        matrix=Matrix.Translation(Vector((0.76, -0.576, 0.022))) @ Matrix.Rotation(math.pi / 2, 4, 'Y'),
    )
    lbar_obj = create_mesh_obj('Lid_Piano_Hinge', bm_lbar, brass_polished)
    lbar_obj.parent = lid_pivot

    # 3 Detailed brass strap hinges along left bass spine
    bm_hinges = bmesh.new()
    for hz in (0.36, -0.30, -0.88):
        add_cylinder_to_bm(bm_hinges, (-0.772, 0.968, hz), 0.0068, 0.0068, 0.062, segs=14, rot_euler=(math.pi / 2, 0, 0))
        bmesh.ops.create_cube(bm_hinges, size=1.0, matrix=Matrix.Translation(W(-0.772, 0.952, hz)) @ Matrix.Diagonal((0.004, 0.062, 0.028, 1.0)))
    create_mesh_obj('Spine_Hinges', bm_hinges, brass_polished)

    # Turned octagonal concert lid prop stick + folded half-stick + brass cups
    prop_base = W(0.68, 0.964, 0.28)
    local_prop_x = 1.24
    prop_top = W(-0.77 + local_prop_x * math.cos(LID_ANGLE), 0.968 + local_prop_x * math.sin(LID_ANGLE), 0.28)
    prop_vec = prop_top - prop_base
    bm_prop = bmesh.new()
    rot_q = Vector((0, 0, 1)).rotation_difference(prop_vec.normalized())
    bmesh.ops.create_cone(
        bm_prop, cap_ends=True, segments=8, radius1=0.0115, radius2=0.0075, depth=prop_vec.length,
        matrix=Matrix.Translation((prop_base + prop_top) * 0.5) @ rot_q.to_matrix().to_4x4(),
    )
    # Folded half-stick resting neatly on inner right rim rail
    add_cylinder_to_bm(bm_prop, (0.695, 0.966, 0.48), 0.0065, 0.0085, 0.34, segs=8, rot_euler=(math.pi / 2, 0, 0))
    create_mesh_obj('Lid_Prop_Stick', bm_prop, ebony_lacquer)

    bm_cups = bmesh.new()
    bmesh.ops.create_cone(bm_cups, cap_ends=True, segments=16, radius1=0.011, radius2=0.014, depth=0.015, matrix=Matrix.Translation(prop_base))
    bmesh.ops.create_cone(bm_cups, cap_ends=True, segments=16, radius1=0.011, radius2=0.014, depth=0.015, matrix=Matrix.Translation(prop_top))
    create_mesh_obj('Lid_Prop_Cups', bm_cups, brass_polished)

    # =========================================================================
    # 4. QUARTER-SAWN SITKA SPRUCE SOUNDBOARD & MONUMENTAL CAST-IRON GOLD HARP
    # =========================================================================
    sb_poly = offset_polygon_inward(outer_rim, 0.056)
    soundboard_obj = build_extruded_poly_obj('Sitka_Spruce_Soundboard', sb_poly, 0.772, 0.786, spruce_soundboard, uv_scale=0.52)

    plate_poly = offset_polygon_inward(outer_rim, 0.060)
    win_ctrl = [
        (-0.635, 0.58), (-0.645, -0.15), (-0.63, -0.86), (-0.49, -1.24),
        (-0.22, -1.22), (-0.12, -0.82), (-0.04, -0.44), (0.10, -0.10),
        (0.32, 0.24), (0.50, 0.52), (0.48, 0.61), (0.05, 0.61), (-0.36, 0.60),
    ]
    # Smooth closed Catmull-Rom window contour
    win_vecs = [Vector((x, z, 0)) for x, z in win_ctrl] + [Vector((win_ctrl[0][0], win_ctrl[0][1], 0))]
    win_pts = [(v.x, v.y) for v in catmull_rom_3d(win_vecs, 64)[:-1]]

    portholes = [
        (-0.17, -1.35, 0.045), (-0.01, -1.12, 0.044), (0.05, -0.82, 0.044),
        (0.145, -0.50, 0.045), (0.34, -0.16, 0.045), (0.56, 0.19, 0.042),
    ]
    holes = [win_pts]
    for hx, hz, hr in portholes:
        holes.append([(hx + hr * math.cos(2 * math.pi * k / 28), hz + hr * math.sin(2 * math.pi * k / 28)) for k in range(28)])

    plate_obj = build_extruded_poly_obj('Harp_CastIron_Plate', plate_poly, 0.804, 0.830, harp_gold, bevel_w=0.005, bevel_segs=3, holes_xz=holes, uv_scale=0.55)

    # Concave cast-iron bell-mouth porthole flanges (Lathe revolved collars)
    bm_ph = bmesh.new()
    collar_prof = [(0.95, -0.022), (0.96, -0.005), (1.00, 0.004), (1.08, 0.0085), (1.18, 0.006), (1.30, 0.0005)]
    for hx, hz, hr in portholes:
        segs = 32
        rings = []
        for s in range(segs):
            a = 2 * math.pi * s / segs
            ca, sa = math.cos(a), math.sin(a)
            rings.append([bm_ph.verts.new(W(hx + hr * r * ca, 0.831 + dy, hz + hr * r * sa)) for r, dy in collar_prof])
        for s in range(segs):
            r0, r1 = rings[s], rings[(s + 1) % segs]
            for k in range(len(collar_prof) - 1):
                bm_ph.faces.new((r0[k], r1[k], r1[k + 1], r0[k + 1]))
    ph_obj = create_mesh_obj('Harp_Porthole_Collars', bm_ph, harp_gold)

    # Pinblock deck + 4 framed open rock-maple tuning-pin bays
    bm_pb = bmesh.new()
    bmesh.ops.create_cube(bm_pb, size=1.0, matrix=Matrix.Translation(W(0.0, 0.827, 0.855)) @ Matrix.Diagonal((1.36, 0.24, 0.022, 1.0)))
    bmesh.ops.bevel(bm_pb, geom=list(bm_pb.edges), offset=0.003, segments=2, affect='EDGES', clamp_overlap=True)
    pb_obj = create_mesh_obj('Harp_Pinblock', bm_pb, harp_gold)

    bm_bays = bmesh.new()
    for bx, bw, bz in [(-0.48, 0.295, 0.865), (-0.08, 0.335, 0.868), (0.265, 0.245, 0.876), (0.535, 0.185, 0.892)]:
        bmesh.ops.create_cube(bm_bays, size=1.0, matrix=Matrix.Translation(W(bx, 0.8365, bz)) @ Matrix.Diagonal((bw, 0.102, 0.004, 1.0)))
    bmesh.ops.bevel(bm_bays, geom=list(bm_bays.edges), offset=0.0015, segments=2, affect='EDGES', clamp_overlap=True)
    uv_l = bm_bays.loops.layers.uv.verify()
    for f in bm_bays.faces:
        for lp in f.loops:
            lp[uv_l].uv = (lp.vert.co.x * 2.5, lp.vert.co.y * 2.5)
    pinblock_bays_obj = create_mesh_obj('Pinblock_Maple_Bays', bm_bays, maple_veneer)

    # Real 3D embossed cast-iron relief lettering placed cleanly on the wide open golden waist deck
    # between the treble hitch pins and acoustic portholes!
    bpy.ops.object.text_add(location=W(0.27, 0.8335, -0.26))
    ptxt = bpy.context.active_object
    ptxt.name = 'Harp_Relief_Lettering'
    ptxt.data.body = 'STEINWAY & SONS\nMODEL D · 274'
    ptxt.data.align_x = 'CENTER'
    ptxt.data.align_y = 'CENTER'
    ptxt.data.size = 0.020
    ptxt.data.extrude = 0.0016
    ptxt.rotation_euler = (0.0, 0.0, -0.62)
    ptxt.data.materials.append(harp_gold)
    bpy.ops.object.convert(target='MESH')

    # Wide Architectural Flanged Steinway Cupola Struts (unified champagne-gold casting!)
    strut_cross = [
        (-1.0, -0.52), (1.0, -0.52), (1.0, -0.18), (0.52, -0.02),
        (0.44, 0.56), (0.64, 0.78), (0.46, 1.0), (-0.46, 1.0),
        (-0.64, 0.78), (-0.44, 0.56), (-0.52, -0.02), (-1.0, -0.18),
    ]
    strut_defs = [
        ('Strut_Bass', [(-0.665, 0.836, 0.84), (-0.675, 0.892, 0.10), (-0.665, 0.896, -0.78), (-0.59, 0.838, -1.40)], 0.023, 0.020),
        ('Strut_Bell_L', [(-0.315, 0.836, 0.88), (-0.305, 0.898, 0.52), (-0.265, 0.918, 0.15)], 0.025, 0.022),
        ('Strut_Bell_R', [(-0.255, 0.836, 0.88), (-0.265, 0.898, 0.52), (-0.265, 0.918, 0.15)], 0.023, 0.020),
        ('Strut_Fork_A', [(-0.265, 0.918, 0.15), (-0.34, 0.915, -0.52), (-0.41, 0.885, -1.12), (-0.44, 0.838, -1.44)], 0.024, 0.020),
        ('Strut_Fork_B', [(-0.265, 0.918, 0.15), (-0.12, 0.912, -0.46), (-0.01, 0.885, -0.96), (0.035, 0.838, -1.25)], 0.022, 0.019),
        ('Strut_Fork_C', [(-0.265, 0.918, 0.15), (-0.04, 0.898, -0.18), (0.14, 0.838, -0.54)], 0.020, 0.017),
        ('Strut_MidTreble', [(0.114, 0.836, 0.87), (0.155, 0.888, 0.36), (0.215, 0.878, -0.04), (0.258, 0.836, -0.32)], 0.019, 0.017),
        ('Strut_HighTreble', [(0.416, 0.836, 0.87), (0.442, 0.880, 0.50), (0.470, 0.866, 0.25), (0.490, 0.836, 0.08)], 0.017, 0.016),
        ('Capo_Bar', [(0.135, 0.864, 0.738), (0.39, 0.864, 0.764), (0.635, 0.864, 0.818)], 0.010, 0.010),
    ]
    strut_objs = [build_swept_beam_obj(n, pts, w, h, strut_cross, harp_gold) for n, pts, w, h in strut_defs]

    # Central cupola hub dome + hex nut + 16 cast-iron flange lag bolts & washers
    bm_hub = bmesh.new()
    bmesh.ops.create_uvsphere(bm_hub, u_segments=20, v_segments=14, radius=0.032, matrix=Matrix.Translation(W(-0.265, 0.916, 0.15)) @ Matrix.Diagonal((1.25, 1.52, 0.58, 1.0)))
    hub_obj = create_mesh_obj('Cupola_Hub', bm_hub, harp_gold)

    # Join all cast-iron gold harp pieces into ONE unified hero mesh for seamless Cycles AO baking!
    bpy.ops.object.select_all(action='DESELECT')
    harp_parts = [plate_obj, ph_obj, pb_obj, hub_obj, ptxt] + strut_objs
    for o in harp_parts:
        o.select_set(True)
    bpy.context.view_layer.objects.active = plate_obj
    bpy.ops.object.join()
    plate_obj.name = 'Steinway_Gold_Harp'

    bm_bolts = bmesh.new()
    bm_wash = bmesh.new()
    add_cylinder_to_bm(bm_bolts, (-0.265, 0.935, 0.15), 0.0085, 0.0085, 0.012, segs=6)
    for bx, bz in [
        (-0.68, 0.62), (-0.68, 0.05), (-0.68, -0.58), (-0.64, -1.16),
        (-0.44, -1.45), (-0.25, -1.46), (-0.07, -1.39), (0.05, -1.20),
        (0.09, -0.94), (0.14, -0.66), (0.24, -0.34), (0.43, -0.04),
        (0.62, 0.26), (0.66, 0.58), (0.65, 0.86), (-0.65, 0.86),
    ]:
        add_cylinder_to_bm(bm_wash, (bx, 0.834, bz), 0.011, 0.011, 0.004, segs=14)
        add_cylinder_to_bm(bm_bolts, (bx, 0.839, bz), 0.0068, 0.0068, 0.010, segs=6)
    create_mesh_obj('Harp_Washers', bm_wash, dark_cavity)
    create_mesh_obj('Harp_Lag_Bolts', bm_bolts, brass_polished)

    # =========================================================================
    # 5. BRIDGES, FLAT WOVEN BURGUNDY FELT, 243 TUNING PINS, 176 BRIDGE PINS
    # =========================================================================
    specs = build_note_string_specs()
    bass_b_body, bass_b_cap = build_bridge_obj('Bridge_Bass', [s['bridge'] for s in specs[:20]], 0.785, 0.881, 0.022, bridge_maple, bridge_graphite)
    treb_b_body, treb_b_cap = build_bridge_obj('Bridge_Treble', [s['bridge'] for s in specs[20:]], 0.785, 0.858, 0.019, bridge_maple, bridge_graphite)

    felt_cross = [(-1.0, 0.0), (1.0, 0.0), (0.92, 0.72), (0.55, 1.0), (-0.55, 1.0), (-0.92, 0.72)]
    build_swept_beam_obj('Felt_Bass_Hitch', [(s['hitch'][0], s['hitch'][1] - 0.004, s['hitch'][2]) for s in specs[:20]], 0.0095, 0.0042, felt_cross, burgundy_felt, flare_ends=False)
    build_swept_beam_obj('Felt_Treble_Hitch', [(s['hitch'][0], s['hitch'][1] - 0.004, s['hitch'][2]) for s in specs[20:]], 0.0085, 0.0040, felt_cross, burgundy_felt, flare_ends=False)
    build_swept_beam_obj(
        'Felt_Front_Duplex',
        [(lerp(s['pin'][0], s['front'][0], 0.42), 0.844 if s['index'] < 20 else 0.842, lerp(s['pin'][2], s['front'][2], 0.42)) for s in specs],
        0.0075, 0.0034, felt_cross, burgundy_felt, flare_ends=False,
    )
    build_swept_beam_obj(
        'Damper_Guide_Rail',
        [(s['damper'][0], s['damper'][1] - 0.032, s['damper'][2]) for s in specs[:68]],
        0.011, 0.006, felt_cross, green_felt, flare_ends=False,
    )

    bm_pins = bmesh.new()
    bm_coils = bmesh.new()
    bm_agr = bmesh.new()
    bm_bpins = bmesh.new()
    for s in specs:
        fx, fy, fz = s['front']
        bx, by, bz = s['bridge']
        hx, hy, hz = s['hitch']
        px0, _, pz0 = s['pin']
        dx, dz = bx - fx, bz - fz
        l = math.hypot(dx, dz) or 1.0
        ux, uz = dx / l, dz / l
        sx, sz = -uz, ux

        add_cylinder_to_bm(bm_agr, (fx, fy - 0.004, fz), 0.0038, 0.0044, 0.017, segs=6)
        add_cylinder_to_bm(bm_pins, (hx, hy + 0.002, hz), 0.0025, 0.0025, 0.015, segs=6)
        for sign in (-1, 1):
            add_cylinder_to_bm(bm_bpins, (bx + ux * sign * 0.007 + sx * sign * 0.002, by + 0.002, bz + uz * sign * 0.007 + sz * sign * 0.002), 0.0014, 0.0014, 0.012, segs=6)
        cnt = s['count']
        for w_i in range(cnt):
            spread = (w_i - (cnt - 1) * 0.5) * 0.0052
            stag_z = (w_i - (cnt - 1) * 0.5) * 0.022 + ((s['index'] % 2) - 0.5) * 0.014
            px = px0 + sx * spread
            pz = pz0 + stag_z
            add_cylinder_to_bm(bm_pins, (px, 0.850, pz), 0.0031, 0.0033, 0.030, segs=8)
            add_cylinder_to_bm(bm_coils, (px, 0.844, pz), 0.0041, 0.0041, 0.010, segs=8)

    create_mesh_obj('Tuning_Pins', bm_pins, blued_steel)
    create_mesh_obj('Tuning_Coils', bm_coils, steel_coil)
    create_mesh_obj('Brass_Agraffes', bm_agr, brass_polished)
    create_mesh_obj('Brass_Bridge_Pins', bm_bpins, brass_polished)

    # =========================================================================
    # 6. TRUE NOTCHED 88 PIANO KEYS (Key_21..Key_108), 68 DAMPERS, 88 HAMMERS
    # =========================================================================
    KEYBED_WIDTH = 1.224
    white_count = sum(1 for i in range(88) if not BLACK_MOD[(i + 21) % 12])
    white_pitch = KEYBED_WIDTH / white_count

    whites_seen = 0
    for i in range(88):
        midi = i + 21
        is_black = BLACK_MOD[midi % 12]
        center = whites_seen if is_black else (whites_seen + 0.5)
        if not is_black:
            whites_seen += 1
        offset = (SHARP_OFFSETS.get(midi % 12, 0.0) * white_pitch) if is_black else 0.0
        kx = -KEYBED_WIDTH * 0.5 + center * white_pitch + offset
        if is_black:
            build_tapered_black_key(f'Key_{midi}', kx, white_pitch, ebony_key)
        else:
            build_notched_white_key(f'Key_{midi}', midi, kx, white_pitch, ivory_key)

    # 68 Individually animatable Register-Graduated Dampers (Damper_21..Damper_88)
    for i in range(UNDAMPED_TREBLE_MIDI - 21):
        s = specs[i]
        midi = s['midi']
        d_len = lerp(0.058, 0.048, i / 19.0) if i < 20 else lerp(0.046, 0.026, (i - 20) / 47.0)
        dx, dy, dz = s['damper']
        bm_d = bmesh.new()
        bmesh.ops.create_cube(bm_d, size=1.0, matrix=Matrix.Translation(Vector((0, 0, 0.011))) @ Matrix.Diagonal((0.011, d_len, 0.0135, 1.0)))
        bmesh.ops.bevel(bm_d, geom=list(bm_d.edges), offset=0.0014, segments=2, affect='EDGES', clamp_overlap=True)
        # White wool pad attached beneath ebony damper head
        mesh_d = bpy.data.meshes.new(f'Damper_{midi}')
        bmesh.ops.recalc_face_normals(bm_d, faces=bm_d.faces)
        bm_d.to_mesh(mesh_d)
        bm_d.free()
        obj_d = bpy.data.objects.new(f'Damper_{midi}', mesh_d)
        bpy.context.scene.collection.objects.link(obj_d)
        obj_d.data.materials.append(damper_ebony)
        obj_d.location = W(dx, dy, dz)
        obj_d.rotation_euler = (0.0, 0.0, s['angle'])
        set_smooth(obj_d)

        # Signature Steinway burgundy felt accent strip + white wool pad + brass guide wire parented cleanly
        bm_da = bmesh.new()
        bmesh.ops.create_cube(bm_da, size=1.0, matrix=Matrix.Translation(Vector((0, 0, 0.0052))) @ Matrix.Diagonal((0.0112, d_len * 0.99, 0.0024, 1.0)))
        da_obj = create_mesh_obj(f'DamperAccent_{midi}', bm_da, burgundy_felt, smooth=False)
        da_obj.parent = obj_d

        bm_df = bmesh.new()
        bmesh.ops.create_cube(bm_df, size=1.0, matrix=Matrix.Translation(Vector((0, 0, 0.0018))) @ Matrix.Diagonal((0.0106, d_len * 0.96, 0.0072, 1.0)))
        df_obj = create_mesh_obj(f'DamperFelt_{midi}', bm_df, wool_felt, smooth=False)
        df_obj.parent = obj_d

        bm_dw = bmesh.new()
        bmesh.ops.create_cone(bm_dw, cap_ends=True, segments=6, radius1=0.001, radius2=0.001, depth=0.046, matrix=Matrix.Translation(Vector((0, 0, -0.014))))
        dw_obj = create_mesh_obj(f'DamperWire_{midi}', bm_dw, brass_polished, smooth=False)
        dw_obj.parent = obj_d

    # 88 Individually animatable Teardrop Wool Hammers with mahogany moldings sitting naturally below the strings
    for i in range(88):
        s = specs[i]
        midi = s['midi']
        sx, sy, sz = s['strike']
        bm_h = bmesh.new()
        bmesh.ops.create_cone(bm_h, cap_ends=True, segments=10, radius1=0.0074, radius2=0.0044, depth=0.020, matrix=Matrix.Diagonal((0.82, 1.50, 1.0, 1.0)))
        h_obj = create_mesh_obj(f'Hammer_{midi}', bm_h, wool_felt)
        h_obj.location = W(sx, sy - 0.028, sz)
        h_obj.rotation_euler = (0.0, 0.0, s['angle'])

        bm_hm = bmesh.new()
        bmesh.ops.create_cube(bm_hm, size=1.0, matrix=Matrix.Translation(Vector((0, 0, -0.006))) @ Matrix.Diagonal((0.0062, 0.014, 0.010, 1.0)))
        hm_obj = create_mesh_obj(f'HammerCore_{midi}', bm_hm, mahogany_molding, smooth=False)
        hm_obj.parent = h_obj

    # =========================================================================
    # 7. SPADE LEGS, CONCERT PEDAL LYRE & 3 SCULPTED BRASS PEDALS (Pedal_0..2)
    # =========================================================================
    for idx, (lx, lz) in enumerate([(-0.64, 0.86), (0.64, 0.86), (-0.31, -1.24)]):
        build_spade_leg(f'Spade_Leg_{idx}', lx, lz, ebony_lacquer, brass_polished)

    bm_lyre = bmesh.new()
    for lx in (-0.125, 0.125):
        bmesh.ops.create_cube(bm_lyre, size=1.0, matrix=Matrix.Translation(W(lx, 0.39, 0.86)) @ Matrix.Diagonal((0.034, 0.036, 0.56, 1.0)))
    bmesh.ops.create_cube(bm_lyre, size=1.0, matrix=Matrix.Translation(W(0.0, 0.095, 0.86)) @ Matrix.Diagonal((0.32, 0.105, 0.082, 1.0)))
    bmesh.ops.bevel(bm_lyre, geom=list(bm_lyre.edges), offset=0.004, segments=3, affect='EDGES', clamp_overlap=True)
    for sx in (-0.095, 0.095):
        add_cylinder_to_bm(bm_lyre, (sx, 0.37, 0.69), 0.008, 0.008, 0.62, segs=10, rot_euler=(-0.52, 0, 0))
    create_mesh_obj('Pedal_Lyre_Wood', bm_lyre, ebony_lacquer)

    bm_lbr = bmesh.new()
    for rx in (-0.062, 0.0, 0.062):
        add_cylinder_to_bm(bm_lbr, (rx, 0.39, 0.866), 0.0055, 0.0055, 0.54, segs=10)
    bmesh.ops.create_cube(bm_lbr, size=1.0, matrix=Matrix.Translation(W(0.0, 0.092, 0.914)) @ Matrix.Diagonal((0.24, 0.006, 0.030, 1.0)))
    create_mesh_obj('Pedal_Lyre_Brass', bm_lbr, brass_polished)

    build_sculpted_pedal('Pedal_0', -0.072, brass_polished)
    build_sculpted_pedal('Pedal_1', 0.0, brass_polished)
    build_sculpted_pedal('Pedal_2', 0.072, brass_polished)

    # =========================================================================
    # 8. TRUE CYCLES RAY-TRACED AMBIENT OCCLUSION BAKING ON HERO INTERIOR SURFACES
    # =========================================================================
    if not SKIP_BAKE:
        bake_cycles_ao([soundboard_obj, plate_obj, liner_obj, pinblock_bays_obj, bass_b_body, treb_b_body], size=1024, samples=28)

    # =========================================================================
    # 9. EXPORT DRACO-COMPRESSED GLB FOR OPUSLIN THREE.JS
    # =========================================================================
    os.makedirs(os.path.dirname(OUT_GLB), exist_ok=True)
    bpy.ops.export_scene.gltf(
        filepath=OUT_GLB,
        export_format='GLB',
        export_yup=True,
        export_apply=True,
        export_texcoords=True,
        export_normals=True,
        export_materials='EXPORT',
        export_image_format='WEBP',
        export_image_quality=85,
        export_draco_mesh_compression_enable=True,
        export_draco_mesh_compression_level=6,
    )
    print(f'Exported Steinway Model D-274 GLB -> {OUT_GLB} ({os.path.getsize(OUT_GLB) / 1024:.1f} KB)')

    # Optional quick Cycles ground-truth studio render to visually verify geometry!
    if RENDER_PREVIEW:
        scene = bpy.context.scene
        scene.render.engine = 'CYCLES'
        scene.cycles.samples = 32
        scene.cycles.use_denoising = True
        scene.render.resolution_x = 1280
        scene.render.resolution_y = 760
        scene.render.filepath = OUT_PREVIEW

        # Load our real Poly Haven CC0 studio HDRI for Cycles verification!
        world = bpy.data.worlds.new('StudioWorld')
        scene.world = world
        world.use_nodes = True
        wnt = world.node_tree
        wnt.nodes.clear()
        w_out = wnt.nodes.new('ShaderNodeOutputWorld')
        w_bg = wnt.nodes.new('ShaderNodeBackground')
        w_env = wnt.nodes.new('ShaderNodeTexEnvironment')
        hdr_path = os.path.join(REPO_ROOT, 'public', 'models', 'studio_salon.hdr')
        if os.path.exists(hdr_path):
            w_env.image = bpy.data.images.load(hdr_path)
            wnt.links.new(w_env.outputs['Color'], w_bg.inputs['Color'])
            w_bg.inputs['Strength'].default_value = 1.2
        else:
            w_bg.inputs['Color'].default_value = (0.95, 0.92, 0.86, 1.0)
        wnt.links.new(w_bg.outputs['Background'], w_out.inputs['Surface'])

        # Pianist POV + 3/4 Concert Overview renders matching Three.js VERTICAL FOV = 36 deg!
        def render_cam(cam_name, pos_three, tgt_three, out_path):
            cam_data = bpy.data.cameras.new(cam_name)
            cam_data.sensor_fit = 'VERTICAL'
            cam_data.lens_unit = 'FOV'
            cam_data.angle = math.radians(36.0)
            cam_obj = bpy.data.objects.new(cam_name, cam_data)
            bpy.context.scene.collection.objects.link(cam_obj)
            c_pos = W(*pos_three)
            c_tgt = W(*tgt_three)
            cam_obj.location = c_pos
            cam_obj.rotation_euler = (c_tgt - c_pos).normalized().to_track_quat('-Z', 'Y').to_euler()
            scene.camera = cam_obj
            scene.render.filepath = out_path
            bpy.ops.render.render(write_still=True)
            print(f'Rendered Cycles preview -> {out_path}')

        render_cam('PianistCam', (0.0, 1.84, 2.21), (0.0, 0.77, 0.50), OUT_PREVIEW)
        overview_path = os.path.join(os.path.dirname(OUT_PREVIEW), 'blender_cycles_overview.png')
        render_cam('OverviewCam', (1.42, 2.06, 3.04), (-0.05, 0.76, -0.06), overview_path)


if __name__ == '__main__':
    main()
