"""
Headless Blender script: generates 9 lightweight low-poly .glb 3D assets
for Dungeon Runner 3D into ../assets/.

Run with:
  D:\blender\blender.exe --background --python tools/gen_assets_blender.py
"""
import math
from pathlib import Path
import bpy

OUT_DIR = Path(__file__).resolve().parent.parent / "assets"
OUT_DIR.mkdir(parents=True, exist_ok=True)


def reset_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def make_mat(name, rgba, roughness=0.55, metallic=0.0, emit_rgba=None, emit_strength=0.0):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    if bsdf:
        bsdf.inputs["Base Color"].default_value = rgba
        if "Roughness" in bsdf.inputs:
            bsdf.inputs["Roughness"].default_value = roughness
        if "Metallic" in bsdf.inputs:
            bsdf.inputs["Metallic"].default_value = metallic
        if emit_rgba and emit_strength > 0:
            if "Emission Color" in bsdf.inputs:
                bsdf.inputs["Emission Color"].default_value = emit_rgba
            elif "Emission" in bsdf.inputs:
                bsdf.inputs["Emission"].default_value = emit_rgba
            if "Emission Strength" in bsdf.inputs:
                bsdf.inputs["Emission Strength"].default_value = emit_strength
    return mat


def assign_mat(obj, mat):
    if obj.data.materials:
        obj.data.materials[0] = mat
    else:
        obj.data.materials.append(mat)


def add_box(loc, scale, mat, rot=(0, 0, 0), bevel=0.0):
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=loc, rotation=rot)
    o = bpy.context.active_object
    o.scale = scale
    if bevel > 0:
        mod = o.modifiers.new("Bevel", "BEVEL")
        mod.width = bevel
        mod.segments = 1
    assign_mat(o, mat)
    return o


def add_sphere(loc, r, mat, scale=(1, 1, 1), segs=12):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=segs, ring_count=max(6, segs // 2), radius=r, location=loc)
    o = bpy.context.active_object
    o.scale = scale
    assign_mat(o, mat)
    return o


def add_cyl(loc, r1, r2, depth, mat, rot=(0, 0, 0), verts=8):
    bpy.ops.mesh.primitive_cone_add(vertices=verts, radius1=r1, radius2=r2, depth=depth, location=loc, rotation=rot)
    o = bpy.context.active_object
    assign_mat(o, mat)
    return o


def add_ico(loc, r, mat, subdiv=1):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=subdiv, radius=r, location=loc)
    o = bpy.context.active_object
    assign_mat(o, mat)
    return o


def add_torus(loc, major_r, minor_r, mat, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_torus_add(
        major_segments=20, minor_segments=8, major_radius=major_r, minor_radius=minor_r, location=loc, rotation=rot
    )
    o = bpy.context.active_object
    assign_mat(o, mat)
    return o


def export_glb(name):
    out = OUT_DIR / f"{name}.glb"
    bpy.ops.export_scene.gltf(
        filepath=str(out),
        export_format="GLB",
        use_selection=False,
        export_apply=True,
    )
    kb = out.stat().st_size / 1024.0
    print(f"[EXPORTED] {out.name}: {kb:.1f} KB")


def build_wall_pillar():
    reset_scene()
    stone = make_mat("Stone", (0.28, 0.32, 0.42, 1.0), roughness=0.85)
    trim = make_mat("Trim", (0.36, 0.40, 0.50, 1.0), roughness=0.75)
    add_box((0, 0, 0.08), (1.04, 1.04, 0.16), trim, bevel=0.02)
    add_box((0, 0, 0.50), (0.94, 0.94, 0.72), stone, bevel=0.03)
    add_box((0, 0, 0.92), (1.04, 1.04, 0.16), trim, bevel=0.02)
    export_glb("wall_pillar")


def build_skeleton():
    reset_scene()
    bone = make_mat("Bone", (0.85, 0.82, 0.75, 1.0), roughness=0.6)
    eye = make_mat("Eye", (1.0, 0.15, 0.15, 1.0), emit_rgba=(1.0, 0.15, 0.15, 1.0), emit_strength=2.5)
    add_sphere((0, 0, 0.85), 0.32, bone)
    add_box((0, -0.12, 0.62), (0.28, 0.24, 0.18), bone)
    for sx in (-1, 1):
        add_sphere((sx * 0.12, -0.26, 0.88), 0.065, eye, segs=8)
        add_cyl((sx * 0.14, 0, 0.25), 0.06, 0.05, 0.50, bone)
        add_cyl((sx * 0.34, -0.08, 0.58), 0.05, 0.04, 0.36, bone, rot=(0.4, 0, 0))
    add_cyl((0, 0, 0.52), 0.20, 0.16, 0.36, bone)
    export_glb("skeleton")


def build_spider():
    reset_scene()
    body = make_mat("Spider", (0.35, 0.24, 0.48, 1.0), roughness=0.55)
    dark = make_mat("Legs", (0.12, 0.10, 0.16, 1.0), roughness=0.4)
    eye = make_mat("Eye", (1.0, 0.85, 0.25, 1.0), emit_rgba=(1.0, 0.85, 0.25, 1.0), emit_strength=2.0)
    add_sphere((0, 0.14, 0.36), 0.34, body, scale=(1.1, 1.25, 0.85))
    add_sphere((0, -0.28, 0.38), 0.22, body)
    for sx in (-1, 1):
        add_sphere((sx * 0.10, -0.45, 0.44), 0.045, eye, segs=8)
        add_sphere((sx * 0.18, -0.40, 0.38), 0.035, eye, segs=8)
    for i in range(4):
        y_off = (i - 1.5) * 0.18
        for sx in (-1, 1):
            add_cyl((sx * 0.38, y_off, 0.26), 0.035, 0.025, 0.52, dark, rot=(0, sx * 0.85, 0), verts=6)
    export_glb("spider")


def build_imp():
    reset_scene()
    skin = make_mat("Imp", (0.88, 0.22, 0.20, 1.0), roughness=0.5)
    horn = make_mat("Horn", (0.35, 0.04, 0.04, 1.0), roughness=0.4)
    eye = make_mat("Eye", (1.0, 0.92, 0.2, 1.0), emit_rgba=(1.0, 0.92, 0.2, 1.0), emit_strength=2.5)
    wing = make_mat("Wing", (0.65, 0.10, 0.12, 1.0), roughness=0.5)
    add_sphere((0, 0, 0.55), 0.28, skin)
    for sx in (-1, 1):
        add_cyl((sx * 0.14, 0, 0.86), 0.06, 0.01, 0.26, horn, rot=(0, sx * 0.35, 0), verts=6)
        add_sphere((sx * 0.10, -0.23, 0.60), 0.055, eye, segs=8)
        add_box((sx * 0.38, 0.10, 0.62), (0.42, 0.04, 0.26), wing, rot=(0, 0, sx * -0.4))
    export_glb("imp")


def build_bone_king():
    reset_scene()
    bone = make_mat("Bone", (0.90, 0.87, 0.78, 1.0), roughness=0.5)
    gold = make_mat("Gold", (1.0, 0.82, 0.22, 1.0), roughness=0.25, metallic=0.8, emit_rgba=(1.0, 0.75, 0.1, 1.0), emit_strength=0.6)
    cloak = make_mat("Cloak", (0.16, 0.12, 0.22, 1.0), roughness=0.8)
    eye = make_mat("Eye", (1.0, 0.12, 0.12, 1.0), emit_rgba=(1.0, 0.12, 0.12, 1.0), emit_strength=3.0)
    add_cyl((0, 0, 0.65), 0.65, 0.42, 1.30, cloak, verts=10)
    add_sphere((0, 0, 1.55), 0.42, bone)
    add_cyl((0, 0, 1.98), 0.36, 0.42, 0.24, gold, verts=8)
    for i in range(6):
        a = i * math.pi / 3
        add_cyl((math.cos(a) * 0.32, math.sin(a) * 0.32, 2.20), 0.07, 0.01, 0.24, gold, verts=5)
    for sx in (-1, 1):
        add_sphere((sx * 0.16, -0.36, 1.60), 0.09, eye, segs=8)
    add_cyl((0.68, -0.15, 1.05), 0.05, 0.05, 2.1, gold, verts=6)
    add_ico((0.68, -0.15, 2.15), 0.18, eye, subdiv=1)
    export_glb("bone_king")


def build_magma_golem():
    reset_scene()
    rock = make_mat("Rock", (0.24, 0.14, 0.12, 1.0), roughness=0.9)
    lava = make_mat("Lava", (1.0, 0.35, 0.02, 1.0), emit_rgba=(1.0, 0.35, 0.02, 1.0), emit_strength=3.0)
    add_box((0, 0, 1.05), (1.25, 0.92, 1.15), rock, bevel=0.08)
    add_ico((0, -0.42, 1.08), 0.36, lava, subdiv=1)
    add_box((0, -0.08, 1.85), (0.64, 0.60, 0.54), rock, bevel=0.05)
    for sx in (-1, 1):
        add_box((sx * 0.34, 0, 0.28), (0.38, 0.44, 0.56), rock, bevel=0.04)
        add_box((sx * 0.90, -0.16, 0.92), (0.48, 0.48, 0.68), rock, bevel=0.05)
        add_sphere((sx * 0.16, -0.38, 1.90), 0.08, lava, segs=8)
    export_glb("magma_golem")


def build_ice_titan():
    reset_scene()
    ice = make_mat("Ice", (0.42, 0.85, 0.95, 1.0), roughness=0.2, metallic=0.2)
    core = make_mat("Core", (0.0, 0.90, 1.0, 1.0), emit_rgba=(0.0, 0.90, 1.0, 1.0), emit_strength=2.8)
    add_ico((0, 0, 1.05), 0.78, ice, subdiv=1)
    add_ico((0, -0.58, 1.08), 0.28, core, subdiv=1)
    for i in range(5):
        a = i * math.pi * 2 / 5
        add_cyl((math.cos(a) * 0.42, math.sin(a) * 0.42, 1.95), 0.15, 0.01, 0.65, core, verts=5)
    for sx in (-1, 1):
        add_cyl((sx * 0.35, 0, 0.28), 0.18, 0.22, 0.56, ice, verts=6)
    export_glb("ice_titan")


def build_thorn_queen():
    reset_scene()
    plant = make_mat("Plant", (0.14, 0.44, 0.18, 1.0), roughness=0.65)
    bloom = make_mat("Bloom", (0.88, 0.22, 0.95, 1.0), emit_rgba=(0.88, 0.22, 0.95, 1.0), emit_strength=2.2)
    add_cyl((0, 0, 0.72), 0.92, 0.36, 1.44, plant, verts=9)
    add_sphere((0, 0, 1.58), 0.40, plant)
    for ox in (-0.42, 0.0, 0.42):
        add_ico((ox, -0.10 if ox == 0 else 0.05, 2.04), 0.24, bloom, subdiv=1)
    export_glb("thorn_queen")


def build_void_overlord():
    reset_scene()
    void = make_mat("Void", (0.24, 0.12, 0.45, 1.0), roughness=0.3, metallic=0.4)
    glow = make_mat("Glow", (0.55, 0.25, 1.0, 1.0), emit_rgba=(0.55, 0.25, 1.0, 1.0), emit_strength=3.0)
    eye = make_mat("Eye", (1.0, 0.95, 0.3, 1.0), emit_rgba=(1.0, 0.95, 0.3, 1.0), emit_strength=3.0)
    add_ico((0, 0, 1.32), 0.68, void, subdiv=1)
    add_sphere((0, -0.60, 1.32), 0.24, eye, segs=10)
    add_torus((0, 0, 1.32), 1.02, 0.06, glow, rot=(1.0, 0.3, 0))
    add_torus((0, 0, 1.32), 1.22, 0.05, glow, rot=(-0.7, 0.9, 0))
    export_glb("void_overlord")


if __name__ == "__main__":
    build_wall_pillar()
    build_skeleton()
    build_spider()
    build_imp()
    build_bone_king()
    build_magma_golem()
    build_ice_titan()
    build_thorn_queen()
    build_void_overlord()
    print("ALL 9 BLENDER GLB ASSETS GENERATED SUCCESSFULLY!")
