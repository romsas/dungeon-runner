"""
Headless Blender script: generates 29 lightweight low-poly .glb 3D assets
for Dungeon Runner 3D into ../assets/.

Run with:
  D:\blender\blender.exe --background --python tools/gen_assets_blender.py
"""
import math
from pathlib import Path
import bpy

OUT_DIR = Path(__file__).resolve().parent.parent / "assets"
OUT_DIR.mkdir(parents=True, exist_ok=True)


def make_tex_mat(name, pattern_fn, size=64, roughness=0.5, metallic=0.0, emit_strength=0.0):
    """Generates a real packed procedural RGBA texture and binds it to Principled BSDF."""
    img = bpy.data.images.new(name=f"{name}_tex", width=size, height=size, alpha=False)
    pixels = [0.0] * (size * size * 4)
    for y in range(size):
        v = y / float(size)
        for x in range(size):
            u = x / float(size)
            r, g, b = pattern_fn(u, v)
            idx = (y * size + x) * 4
            pixels[idx] = max(0.0, min(1.0, r))
            pixels[idx + 1] = max(0.0, min(1.0, g))
            pixels[idx + 2] = max(0.0, min(1.0, b))
            pixels[idx + 3] = 1.0
    img.pixels.foreach_set(pixels)
    img.pack()

    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    nt = mat.node_tree
    bsdf = nt.nodes.get("Principled BSDF")
    tex_node = nt.nodes.new("ShaderNodeTexImage")
    tex_node.image = img
    if bsdf:
        nt.links.new(tex_node.outputs["Color"], bsdf.inputs["Base Color"])
        if "Roughness" in bsdf.inputs:
            bsdf.inputs["Roughness"].default_value = roughness
        if "Metallic" in bsdf.inputs:
            bsdf.inputs["Metallic"].default_value = metallic
        if emit_strength > 0:
            if "Emission Color" in bsdf.inputs:
                nt.links.new(tex_node.outputs["Color"], bsdf.inputs["Emission Color"])
            if "Emission Strength" in bsdf.inputs:
                bsdf.inputs["Emission Strength"].default_value = emit_strength
    return mat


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


def build_fire_elemental():
    reset_scene()
    def fire_pat(u, v):
        w = math.sin(u * 18.8 + math.sin(v * 12.5) * 1.5) * 0.5 + 0.5
        return (1.0, 0.25 + 0.55 * w, 0.04 + 0.15 * w * v)
    plasma = make_tex_mat("FirePlasma", fire_pat, roughness=0.25, emit_strength=1.4)
    ember = make_mat("Ember", (1.0, 0.88, 0.15, 1.0), emit_rgba=(1.0, 0.78, 0.1, 1.0), emit_strength=2.5)
    char = make_mat("Char", (0.18, 0.08, 0.06, 1.0), roughness=0.9)
    add_ico((0, 0, 0.82), 0.38, plasma, subdiv=2)
    add_cyl((0, 0, 1.28), 0.26, 0.02, 0.45, ember, verts=7)
    for i in range(4):
        a = i * math.pi / 2
        add_box((math.cos(a) * 0.46, math.sin(a) * 0.46, 0.72), (0.16, 0.16, 0.28), char, rot=(0.3, 0.2, a))
    for sx in (-1, 1):
        add_sphere((sx * 0.13, -0.34, 0.86), 0.07, ember, segs=8)
    export_glb("fire_elemental")


def build_lava_brute():
    reset_scene()
    def magma_rock(u, v):
        crack = abs(math.sin(u * 25.0 + math.cos(v * 20.0) * 1.8) * math.cos(v * 22.0))
        if crack < 0.12:
            return (1.0, 0.38, 0.04)
        return (0.20 + 0.06 * crack, 0.11 + 0.03 * crack, 0.10)
    rock = make_tex_mat("MagmaRock", magma_rock, roughness=0.85, emit_strength=0.35)
    lava = make_mat("LavaGlow", (1.0, 0.40, 0.03, 1.0), emit_rgba=(1.0, 0.35, 0.02, 1.0), emit_strength=2.8)
    add_box((0, 0, 0.82), (0.86, 0.64, 0.82), rock, bevel=0.06)
    add_ico((0, -0.32, 0.86), 0.22, lava, subdiv=1)
    add_box((0, -0.06, 1.36), (0.44, 0.42, 0.36), rock, bevel=0.04)
    for sx in (-1, 1):
        add_sphere((sx * 0.11, -0.26, 1.38), 0.065, lava, segs=8)
        add_box((sx * 0.24, 0, 0.22), (0.26, 0.30, 0.44), rock, bevel=0.03)
        add_box((sx * 0.60, -0.10, 0.76), (0.28, 0.30, 0.54), rock, bevel=0.04)
        add_cyl((sx * 0.38, 0.08, 1.28), 0.10, 0.02, 0.28, lava, rot=(0, sx * 0.4, 0), verts=5)
    export_glb("lava_brute")


def build_ice_golem():
    reset_scene()
    def frost_pat(u, v):
        f = (math.sin(u * 30.0) * math.sin(v * 30.0)) * 0.5 + 0.5
        return (0.35 + 0.45 * f, 0.78 + 0.18 * f, 0.92 + 0.08 * f)
    ice = make_tex_mat("FrostArmor", frost_pat, roughness=0.18, metallic=0.25, emit_strength=0.25)
    core = make_mat("IceCore", (0.1, 0.92, 1.0, 1.0), emit_rgba=(0.0, 0.88, 1.0, 1.0), emit_strength=2.4)
    add_ico((0, 0, 0.78), 0.46, ice, subdiv=1)
    add_ico((0, -0.36, 0.80), 0.18, core, subdiv=1)
    for i in range(4):
        a = i * math.pi / 2 + 0.4
        add_cyl((math.cos(a) * 0.26, math.sin(a) * 0.26, 1.24), 0.10, 0.01, 0.42, core, rot=(0.2, 0.2, a), verts=5)
    for sx in (-1, 1):
        add_cyl((sx * 0.22, 0, 0.22), 0.12, 0.14, 0.44, ice, verts=6)
        add_box((sx * 0.48, -0.06, 0.74), (0.20, 0.22, 0.42), ice, bevel=0.03)
    export_glb("ice_golem")


def build_frost_wisp():
    reset_scene()
    def aurora_pat(u, v):
        s = math.sin((u + v) * 20.0) * 0.5 + 0.5
        return (0.45 + 0.35 * s, 0.85 + 0.12 * s, 1.0)
    wisp = make_tex_mat("FrostAurora", aurora_pat, roughness=0.15, emit_strength=1.5)
    ring_m = make_mat("IceHalo", (0.2, 0.95, 1.0, 1.0), emit_rgba=(0.2, 0.95, 1.0, 1.0), emit_strength=2.2)
    add_sphere((0, 0, 0.85), 0.28, wisp, segs=12)
    add_cyl((0, 0.14, 0.54), 0.03, 0.18, 0.44, wisp, rot=(-0.3, 0, 0), verts=7)
    add_torus((0, 0, 0.85), 0.40, 0.035, ring_m, rot=(0.5, 0.3, 0))
    for sx in (-1, 1):
        add_sphere((sx * 0.09, -0.24, 0.88), 0.05, ring_m, segs=8)
    export_glb("frost_wisp")


def build_spore_spitter():
    reset_scene()
    def cap_pat(u, v):
        # Bioluminescent spotted mushroom cap
        gx = (u * 6.0) % 1.0 - 0.5
        gy = (v * 6.0) % 1.0 - 0.5
        d = math.hypot(gx, gy)
        if d < 0.22:
            return (0.92, 0.28, 1.0)
        return (0.22, 0.58 + 0.15 * v, 0.14)
    cap = make_tex_mat("SporeCap", cap_pat, roughness=0.45, emit_strength=0.45)
    stem = make_mat("Stem", (0.78, 0.74, 0.62, 1.0), roughness=0.7)
    eye = make_mat("Eye", (0.85, 1.0, 0.15, 1.0), emit_rgba=(0.75, 1.0, 0.1, 1.0), emit_strength=2.4)
    add_cyl((0, 0, 0.32), 0.24, 0.18, 0.64, stem, verts=8)
    add_cyl((0, 0, 0.78), 0.56, 0.10, 0.44, cap, verts=12)
    add_sphere((0, 0, 0.94), 0.16, cap, segs=10)
    for sx in (-1, 1):
        add_sphere((sx * 0.11, -0.19, 0.44), 0.06, eye, segs=8)
    export_glb("spore_spitter")


def build_thorn_stalker():
    reset_scene()
    def bark_pat(u, v):
        stripe = math.sin(u * 40.0 + math.sin(v * 14.0)) * 0.5 + 0.5
        return (0.10 + 0.08 * stripe, 0.32 + 0.22 * stripe, 0.12 + 0.06 * stripe)
    bark = make_tex_mat("ThornBark", bark_pat, roughness=0.75)
    thorn = make_mat("Thorn", (0.75, 0.15, 0.45, 1.0), emit_rgba=(0.75, 0.15, 0.45, 1.0), emit_strength=1.2)
    eye = make_mat("Eye", (1.0, 0.2, 0.2, 1.0), emit_rgba=(1.0, 0.2, 0.2, 1.0), emit_strength=2.6)
    add_cyl((0, 0, 0.62), 0.36, 0.16, 0.76, bark, verts=8)
    add_sphere((0, -0.06, 1.04), 0.24, bark, segs=10)
    for i in range(5):
        a = i * math.pi * 2 / 5
        add_cyl((math.cos(a) * 0.28, math.sin(a) * 0.28, 0.72), 0.07, 0.01, 0.32, thorn, rot=(math.sin(a)*0.8, -math.cos(a)*0.8, 0), verts=5)
    for sx in (-1, 1):
        add_sphere((sx * 0.10, -0.25, 1.06), 0.06, eye, segs=8)
        add_cyl((sx * 0.16, 0, 0.20), 0.07, 0.06, 0.40, bark, verts=6)
    export_glb("thorn_stalker")


def build_void_eye():
    reset_scene()
    def iris_pat(u, v):
        vein = abs(math.sin(u * 35.0 + math.cos(v * 18.0) * 2.0))
        return (0.28 + 0.35 * (1.0 - vein), 0.10 + 0.08 * vein, 0.55 + 0.35 * (1.0 - vein))
    shell = make_tex_mat("VoidShell", iris_pat, roughness=0.25, emit_strength=0.65)
    pupil = make_mat("VoidPupil", (1.0, 0.90, 0.20, 1.0), emit_rgba=(1.0, 0.85, 0.15, 1.0), emit_strength=3.0)
    ring = make_mat("VoidRing", (0.65, 0.35, 1.0, 1.0), emit_rgba=(0.65, 0.35, 1.0, 1.0), emit_strength=2.4)
    add_sphere((0, 0, 0.88), 0.38, shell, segs=14)
    add_sphere((0, -0.32, 0.88), 0.16, pupil, segs=10)
    add_torus((0, 0, 0.88), 0.52, 0.04, ring, rot=(0.8, 0.4, 0))
    add_torus((0, 0, 0.88), 0.58, 0.03, ring, rot=(-0.6, 0.8, 0))
    export_glb("void_eye")


def build_ember_mage():
    reset_scene()
    def flame_pat(u, v):
        # Dark crimson robe with rising orange-yellow flame streaks
        flick = math.sin(u * 26.0 + math.sin(v * 11.0) * 2.5) * 0.5 + 0.5
        heat = min(1.0, max(0.0, (1.0 - v) * 1.25 - 0.30 + flick * 0.30))
        return (0.30 + 0.70 * heat, 0.05 + 0.55 * heat * heat, 0.06 + 0.12 * heat)
    robe = make_tex_mat("EmberRobe", flame_pat, roughness=0.6, emit_strength=0.5)
    dark = make_mat("EmberDark", (0.16, 0.04, 0.06, 1.0), roughness=0.7)
    eye = make_mat("EmberEye", (1.0, 0.90, 0.15, 1.0), emit_rgba=(1.0, 0.88, 0.10, 1.0), emit_strength=3.0)
    orb = make_mat("FireOrb", (1.0, 0.45, 0.05, 1.0), emit_rgba=(1.0, 0.40, 0.02, 1.0), emit_strength=3.2)
    add_cyl((0, 0, 0.50), 0.42, 0.15, 1.00, robe, verts=9)
    add_sphere((0, 0, 0.98), 0.18, dark, segs=10)
    add_cyl((0, 0.03, 1.10), 0.22, 0.04, 0.30, dark, verts=8)
    for sx in (-1, 1):
        add_sphere((sx * 0.07, -0.20, 0.98), 0.045, eye, segs=8)
        add_cyl((sx * 0.26, -0.04, 0.70), 0.09, 0.05, 0.42, robe, rot=(0, sx * 0.45, 0), verts=6)
    add_cyl((0.40, -0.08, 0.55), 0.03, 0.03, 1.10, dark, verts=6)
    add_ico((0.40, -0.08, 1.16), 0.10, orb, subdiv=1)
    export_glb("ember_mage")


def build_magma_bomber():
    reset_scene()
    def lava_pat(u, v):
        # Dark volcanic rock with glowing orange lava cracks
        w = math.sin(u * 15.0 + math.sin(v * 12.0) * 2.5) + math.sin(v * 16.0 + math.cos(u * 10.0) * 2.5)
        glow = max(0.0, 1.0 - abs(w) * 2.4)
        rock = 0.15 + 0.05 * math.sin(u * 42.0) * math.sin(v * 38.0)
        return (rock + 0.85 * glow, rock * 0.75 + 0.30 * glow, rock * 0.65 + 0.02 * glow)
    rock = make_tex_mat("MagmaRock", lava_pat, roughness=0.85, emit_strength=0.6)
    bomb = make_mat("Bomb", (0.95, 0.35, 0.03, 1.0), emit_rgba=(1.0, 0.35, 0.02, 1.0), emit_strength=2.6)
    fuse_m = make_mat("Fuse", (0.35, 0.25, 0.15, 1.0), roughness=0.8)
    spark = make_mat("Spark", (1.0, 0.85, 0.20, 1.0), emit_rgba=(1.0, 0.80, 0.15, 1.0), emit_strength=3.0)
    eye = make_mat("MagmaEye", (1.0, 0.55, 0.05, 1.0), emit_rgba=(1.0, 0.50, 0.03, 1.0), emit_strength=2.8)
    add_box((0, 0, 0.42), (0.85, 0.70, 0.62), rock, bevel=0.06)
    add_box((0, -0.06, 0.82), (0.52, 0.48, 0.36), rock, bevel=0.04)
    for sx in (-1, 1):
        add_sphere((sx * 0.13, -0.30, 0.84), 0.06, eye, segs=8)
        add_box((sx * 0.30, 0, 0.14), (0.26, 0.30, 0.28), rock, bevel=0.03)
    add_sphere((0, 0.48, 0.62), 0.30, bomb, segs=12)
    add_cyl((0, 0.48, 0.96), 0.03, 0.02, 0.18, fuse_m, rot=(0.3, 0, 0), verts=5)
    add_ico((0, 0.51, 1.06), 0.05, spark, subdiv=1)
    export_glb("magma_bomber")


def build_cryo_archer():
    reset_scene()
    def ice_pat(u, v):
        facet = math.sin(u * 20.0 + v * 13.0) * math.sin(u * 8.0 - v * 24.0)
        sheen = facet * 0.5 + 0.5
        return (0.52 + 0.28 * sheen, 0.76 + 0.18 * sheen, 0.94 + 0.06 * sheen)
    armor = make_tex_mat("CryoArmor", ice_pat, roughness=0.25, metallic=0.15)
    ice = make_mat("CryoIce", (0.55, 0.88, 0.98, 1.0), roughness=0.15, metallic=0.2)
    eye = make_mat("CryoEye", (0.15, 0.95, 1.0, 1.0), emit_rgba=(0.10, 0.95, 1.0, 1.0), emit_strength=2.8)
    string_m = make_mat("BowString", (0.85, 0.95, 1.0, 1.0), emit_rgba=(0.60, 0.90, 1.0, 1.0), emit_strength=1.0)
    add_cyl((0, 0, 0.52), 0.26, 0.14, 0.72, armor, verts=7)
    add_sphere((0, 0, 1.02), 0.20, armor, segs=10)
    for sx in (-1, 1):
        add_sphere((sx * 0.08, -0.17, 1.04), 0.045, eye, segs=8)
        add_cyl((sx * 0.12, 0, 0.14), 0.06, 0.05, 0.28, ice, verts=6)
    add_torus((0, -0.34, 0.70), 0.30, 0.035, ice, rot=(math.pi / 2, 0, 0))
    add_cyl((0, -0.34, 0.70), 0.012, 0.012, 0.58, string_m, verts=4)
    export_glb("cryo_archer")


def build_blizzard_orb():
    reset_scene()
    def swirl_pat(u, v):
        ang = math.atan2(v - 0.5, u - 0.5)
        rad = math.hypot(u - 0.5, v - 0.5)
        swirl = math.sin(ang * 3.0 + rad * 26.0) * 0.5 + 0.5
        return (0.30 + 0.50 * swirl, 0.72 + 0.22 * swirl, 0.92 + 0.08 * swirl)
    orb = make_tex_mat("BlizzardOrb", swirl_pat, roughness=0.15, emit_strength=1.6)
    blade = make_mat("FrostBlade", (0.45, 0.85, 1.0, 1.0), roughness=0.1, metallic=0.25, emit_rgba=(0.30, 0.80, 1.0, 1.0), emit_strength=0.8)
    add_sphere((0, 0, 0.85), 0.30, orb, segs=14)
    for i in range(3):
        a = i * math.pi * 2 / 3
        add_cyl((math.cos(a) * 0.42, math.sin(a) * 0.42, 0.85), 0.10, 0.01, 0.55, blade,
                rot=(-0.9 * math.sin(a), 0.9 * math.cos(a), 0), verts=5)
    export_glb("blizzard_orb")


def build_vine_lancer():
    reset_scene()
    def bark_pat(u, v):
        stripe = math.sin(u * 32.0 + math.sin(v * 15.0) * 2.0) * 0.5 + 0.5
        return (0.14 + 0.10 * stripe, 0.30 + 0.22 * stripe, 0.10 + 0.06 * stripe)
    bark = make_tex_mat("VineBark", bark_pat, roughness=0.8)
    leaf = make_mat("Leaf", (0.20, 0.62, 0.18, 1.0), roughness=0.55)
    thorn = make_mat("VineThorn", (0.55, 0.75, 0.25, 1.0), roughness=0.4)
    eye = make_mat("VineEye", (0.35, 1.0, 0.25, 1.0), emit_rgba=(0.30, 1.0, 0.20, 1.0), emit_strength=2.6)
    add_cyl((0, 0, 0.55), 0.30, 0.14, 0.80, bark, verts=8)
    add_sphere((0, -0.04, 1.02), 0.22, bark, segs=10)
    for i in range(5):
        a = i * math.pi * 2 / 5
        add_cyl((math.cos(a) * 0.16, math.sin(a) * 0.16 - 0.04, 1.17), 0.07, 0.01, 0.26, leaf,
                rot=(-0.5 * math.sin(a), 0.5 * math.cos(a), 0), verts=4)
    for sx in (-1, 1):
        add_sphere((sx * 0.09, -0.22, 1.04), 0.05, eye, segs=8)
        add_cyl((sx * 0.14, 0, 0.16), 0.06, 0.05, 0.32, bark, verts=6)
    add_cyl((0.16, -0.45, 0.78), 0.03, 0.02, 1.10, thorn, rot=(math.pi / 2, 0, 0), verts=6)
    add_cyl((0.16, -1.06, 0.78), 0.05, 0.005, 0.20, thorn, rot=(math.pi / 2, 0, 0), verts=5)
    for i in range(3):
        add_cyl((0.16, -0.30 - i * 0.30, 0.84), 0.025, 0.005, 0.12, thorn, rot=(0.4, 0, 0), verts=4)
    export_glb("vine_lancer")


def build_void_weaver():
    reset_scene()
    def cosmic_pat(u, v):
        vein = abs(math.sin(u * 26.0 + math.cos(v * 15.0) * 2.5))
        star = 1.0 if math.sin(u * 95.0) * math.sin(v * 88.0) > 0.93 else 0.0
        glow = 1.0 - vein
        return (0.14 + 0.30 * glow + star, 0.06 + 0.12 * glow + star, 0.28 + 0.38 * glow + star)
    body = make_tex_mat("VoidWeave", cosmic_pat, roughness=0.3, metallic=0.3, emit_strength=0.7)
    eye = make_mat("WeaverEye", (1.0, 0.85, 0.15, 1.0), emit_rgba=(1.0, 0.82, 0.10, 1.0), emit_strength=3.2)
    tent = make_mat("Tentacle", (0.45, 0.20, 0.70, 1.0), roughness=0.4, emit_rgba=(0.40, 0.15, 0.70, 1.0), emit_strength=0.5)
    add_ico((0, 0, 0.85), 0.38, body, subdiv=2)
    add_sphere((0, -0.30, 0.88), 0.13, eye, segs=10)
    for i in range(4):
        a = math.pi / 4 + i * math.pi / 2
        ox, oy = math.cos(a), math.sin(a)
        add_cyl((ox * 0.26, oy * 0.26, 0.50), 0.07, 0.05, 0.24, tent, rot=(-0.40 * oy, 0.40 * ox, 0), verts=6)
        add_cyl((ox * 0.32, oy * 0.32, 0.28), 0.05, 0.03, 0.22, tent, rot=(-0.20 * oy, 0.20 * ox, 0), verts=6)
        add_cyl((ox * 0.34, oy * 0.34, 0.10), 0.03, 0.008, 0.18, tent, verts=5)
    export_glb("void_weaver")


def build_shadow_dasher():
    reset_scene()
    def vein_pat(u, v):
        # Dark obsidian-crimson armor with glowing red veins
        vein = abs(math.sin(u * 22.0 + math.sin(v * 13.0) * 2.5))
        glow = max(0.0, 1.0 - vein * 3.0)
        base = 0.10 + 0.04 * math.sin(u * 40.0) * math.sin(v * 36.0)
        return (base + 0.75 * glow, base * 0.55 + 0.06 * glow, base * 0.65 + 0.05 * glow)
    armor = make_tex_mat("ShadowArmor", vein_pat, roughness=0.45, metallic=0.35, emit_strength=0.55)
    blade = make_mat("BladeArm", (0.85, 0.08, 0.10, 1.0), emit_rgba=(1.0, 0.10, 0.08, 1.0), emit_strength=2.4)
    horn = make_mat("Horn", (0.12, 0.08, 0.10, 1.0), roughness=0.5)
    eye = make_mat("DasherEye", (1.0, 0.12, 0.15, 1.0), emit_rgba=(1.0, 0.10, 0.12, 1.0), emit_strength=3.0)
    add_cyl((0, 0, 0.52), 0.30, 0.16, 0.72, armor, verts=8)
    add_box((0, -0.02, 0.98), (0.44, 0.40, 0.30), armor, bevel=0.04)
    add_cyl((0, 0.02, 1.16), 0.20, 0.06, 0.22, horn, verts=7)
    for sx in (-1, 1):
        add_cyl((sx * 0.16, 0.02, 1.24), 0.05, 0.008, 0.24, horn, rot=(0, sx * 0.5, 0), verts=5)
        add_sphere((sx * 0.09, -0.20, 0.98), 0.05, eye, segs=8)
        add_cyl((sx * 0.13, 0, 0.14), 0.07, 0.06, 0.28, armor, verts=6)
        # Jagged glowing blade-arms angled forward-down
        add_cyl((sx * 0.34, -0.10, 0.62), 0.09, 0.015, 0.55, blade, rot=(-0.9, 0, sx * 0.35), verts=4)
        add_cyl((sx * 0.42, -0.28, 0.42), 0.05, 0.008, 0.30, blade, rot=(-1.1, 0, sx * 0.3), verts=4)
    export_glb("shadow_dasher")


def build_void_assassin():
    reset_scene()
    def shadow_pat(u, v):
        # Cosmic-shadow cloak: deep purple-black with faint violet nebula streaks
        neb = math.sin(u * 14.0 + math.cos(v * 9.0) * 2.0) * math.sin(v * 17.0 + math.sin(u * 8.0))
        neb = max(0.0, neb)
        star = 1.0 if math.sin(u * 90.0) * math.sin(v * 84.0) > 0.95 else 0.0
        return (0.08 + 0.22 * neb + star, 0.04 + 0.08 * neb + star, 0.16 + 0.34 * neb + star)
    cloak = make_tex_mat("ShadowCloak", shadow_pat, roughness=0.65, emit_strength=0.4)
    dagger = make_mat("VoidDagger", (0.60, 0.20, 0.95, 1.0), emit_rgba=(0.55, 0.15, 1.0, 1.0), emit_strength=2.6)
    eye = make_mat("AssassinEye", (1.0, 0.15, 0.85, 1.0), emit_rgba=(1.0, 0.10, 0.80, 1.0), emit_strength=3.0)
    add_cyl((0, 0, 0.48), 0.28, 0.13, 0.68, cloak, verts=8)
    add_sphere((0, 0.02, 0.96), 0.19, cloak, segs=10)
    add_cyl((0, 0.04, 1.08), 0.21, 0.04, 0.26, cloak, verts=8)
    for sx in (-1, 1):
        add_sphere((sx * 0.08, -0.16, 0.96), 0.045, eye, segs=8)
        add_cyl((sx * 0.12, 0, 0.12), 0.06, 0.05, 0.24, cloak, verts=6)
        # Twin violet daggers held low at the sides, tips forward
        add_cyl((sx * 0.30, -0.14, 0.52), 0.045, 0.006, 0.42, dagger, rot=(math.pi / 2 - 0.35, 0, sx * 0.15), verts=4)
    export_glb("void_assassin")


def build_sand_pharaoh():
    reset_scene()
    def stripe_pat(u, v):
        # Sandstone-gold horizontal stripes with faint hieroglyph noise
        stripe = math.sin(v * 30.0) * 0.5 + 0.5
        grain = math.sin(u * 55.0) * math.sin(v * 48.0) * 0.5 + 0.5
        return (0.72 + 0.16 * stripe + 0.06 * grain, 0.55 + 0.20 * stripe + 0.05 * grain, 0.22 + 0.10 * grain)
    robe = make_tex_mat("PharaohRobe", stripe_pat, roughness=0.55, metallic=0.25)
    gold = make_mat("PharaohGold", (1.0, 0.80, 0.20, 1.0), roughness=0.25, metallic=0.85, emit_rgba=(1.0, 0.75, 0.10, 1.0), emit_strength=0.5)
    eye = make_mat("PharaohEye", (0.15, 0.95, 1.0, 1.0), emit_rgba=(0.10, 0.95, 1.0, 1.0), emit_strength=3.0)
    add_cyl((0, 0, 0.70), 0.55, 0.30, 1.40, robe, verts=10)
    add_box((0, -0.02, 1.62), (0.50, 0.46, 0.40), robe, bevel=0.04)
    # Wide nemes headdress
    add_box((0, 0.02, 1.86), (0.86, 0.60, 0.30), gold, bevel=0.05)
    for sx in (-1, 1):
        add_box((sx * 0.38, 0.06, 1.52), (0.16, 0.44, 0.55), gold, bevel=0.03)
    add_cyl((0, -0.24, 1.98), 0.07, 0.02, 0.24, gold, rot=(0.35, 0, 0), verts=5)
    for sx in (-1, 1):
        add_sphere((sx * 0.12, -0.26, 1.64), 0.06, eye, segs=8)
        add_cyl((sx * 0.18, 0, 0.18), 0.10, 0.09, 0.36, gold, verts=6)
    # Golden ankh staff in right hand
    add_cyl((0.52, -0.10, 0.95), 0.035, 0.035, 1.90, gold, verts=6)
    add_torus((0.52, -0.10, 2.00), 0.11, 0.035, gold, rot=(math.pi / 2, 0, 0))
    add_box((0.52, -0.10, 1.80), (0.24, 0.05, 0.05), gold)
    export_glb("sand_pharaoh")


def build_plague_hydra():
    reset_scene()
    def toxic_pat(u, v):
        # Mottled dark-green toxic scales
        cell = math.sin(u * 24.0 + math.sin(v * 18.0) * 2.0) * math.sin(v * 22.0 + math.cos(u * 16.0) * 2.0)
        mottle = cell * 0.5 + 0.5
        return (0.08 + 0.14 * mottle, 0.22 + 0.26 * mottle, 0.06 + 0.08 * mottle)
    scales = make_tex_mat("ToxicScales", toxic_pat, roughness=0.7, emit_strength=0.25)
    belly = make_mat("HydraBelly", (0.45, 0.55, 0.25, 1.0), roughness=0.6)
    eye = make_mat("HydraEye", (0.35, 1.0, 0.10, 1.0), emit_rgba=(0.30, 1.0, 0.08, 1.0), emit_strength=3.0)
    add_ico((0, 0.05, 0.85), 0.72, scales, subdiv=2)
    add_ico((0, -0.30, 0.70), 0.45, belly, subdiv=1)
    for sx in (-1, 1):
        add_cyl((sx * 0.42, 0.10, 0.22), 0.16, 0.20, 0.44, scales, verts=7)
    # 3 serpent heads on necks, center + two flanking
    heads = [(0.0, -0.55, 1.75, 0.0), (-0.55, -0.35, 1.55, 0.5), (0.55, -0.35, 1.55, -0.5)]
    for hx, hy, hz, tilt in heads:
        add_cyl((hx * 0.5, hy * 0.5 + 0.15, (hz + 0.9) / 2), 0.13, 0.09, hz - 0.7, scales,
                rot=(-0.35, 0, tilt), verts=6)
        add_box((hx, hy, hz), (0.30, 0.42, 0.24), scales, bevel=0.04)
        add_box((hx, hy - 0.24, hz - 0.06), (0.20, 0.18, 0.12), scales, bevel=0.02)
        for ex in (-1, 1):
            add_sphere((hx + ex * 0.09, hy - 0.20, hz + 0.06), 0.045, eye, segs=8)
    export_glb("plague_hydra")


def build_storm_warden():
    reset_scene()
    def steel_pat(u, v):
        # Dark steel with glowing cyan lightning veins
        bolt = abs(math.sin(u * 18.0 + math.sin(v * 26.0) * 3.0))
        vein = max(0.0, 1.0 - bolt * 3.5)
        base = 0.16 + 0.05 * math.sin(u * 45.0) * math.sin(v * 40.0)
        return (base + 0.10 * vein, base + 0.55 * vein, base + 0.70 * vein)
    armor = make_tex_mat("StormArmor", steel_pat, roughness=0.35, metallic=0.6, emit_strength=0.6)
    steel = make_mat("StormSteel", (0.28, 0.32, 0.40, 1.0), roughness=0.3, metallic=0.7)
    core = make_mat("StormCore", (0.15, 0.90, 1.0, 1.0), emit_rgba=(0.10, 0.90, 1.0, 1.0), emit_strength=3.2)
    add_cyl((0, 0, 0.75), 0.42, 0.24, 1.10, armor, verts=9)
    add_box((0, -0.02, 1.58), (0.42, 0.40, 0.36), steel, bevel=0.04)
    add_ico((0, -0.24, 1.05), 0.16, core, subdiv=1)
    for sx in (-1, 1):
        add_sphere((sx * 0.10, -0.22, 1.60), 0.05, core, segs=8)
        add_cyl((sx * 0.16, 0, 0.20), 0.11, 0.10, 0.40, steel, verts=6)
        # Floating shoulder pauldrons (detached, hovering above arms)
        add_box((sx * 0.52, 0, 1.30), (0.34, 0.30, 0.18), steel, bevel=0.04, rot=(0, sx * 0.25, 0))
        add_cyl((sx * 0.52, 0, 1.14), 0.05, 0.01, 0.14, core, verts=5)
    # Tall electric spear
    add_cyl((-0.55, -0.08, 1.05), 0.035, 0.035, 2.00, steel, verts=6)
    add_cyl((-0.55, -0.08, 2.15), 0.09, 0.005, 0.34, core, verts=5)
    export_glb("storm_warden")


def build_blood_lord():
    reset_scene()
    def cloak_pat(u, v):
        # Dark-red ornate damask cloak with gold filigree swirls
        swirl = math.sin(u * 20.0 + math.sin(v * 12.0) * 2.0) * math.sin(v * 18.0 + math.cos(u * 10.0) * 2.0)
        orn = max(0.0, swirl)
        return (0.28 + 0.30 * orn, 0.04 + 0.16 * orn, 0.06 + 0.05 * orn)
    cloak = make_tex_mat("BloodCloak", cloak_pat, roughness=0.6, metallic=0.15)
    dark = make_mat("LordDark", (0.10, 0.03, 0.05, 1.0), roughness=0.5)
    gold = make_mat("LordGold", (1.0, 0.80, 0.20, 1.0), roughness=0.25, metallic=0.85)
    eye = make_mat("LordEye", (1.0, 0.08, 0.10, 1.0), emit_rgba=(1.0, 0.06, 0.08, 1.0), emit_strength=3.0)
    sword = make_mat("Greatsword", (0.75, 0.06, 0.10, 1.0), roughness=0.3, metallic=0.5, emit_rgba=(0.9, 0.05, 0.08, 1.0), emit_strength=1.2)
    add_cyl((0, 0, 0.72), 0.52, 0.26, 1.30, cloak, verts=10)
    add_box((0, -0.02, 1.60), (0.44, 0.42, 0.38), dark, bevel=0.04)
    # High collar
    add_cyl((0, 0.10, 1.80), 0.34, 0.14, 0.42, dark, rot=(-0.25, 0, 0), verts=8)
    # Horned crown
    add_cyl((0, 0, 1.92), 0.24, 0.20, 0.14, gold, verts=8)
    for sx in (-1, 1):
        add_cyl((sx * 0.18, 0, 2.02), 0.05, 0.008, 0.22, gold, rot=(0, sx * 0.45, 0), verts=5)
    for sx in (-1, 1):
        add_sphere((sx * 0.11, -0.24, 1.62), 0.055, eye, segs=8)
        add_cyl((sx * 0.17, 0, 0.18), 0.10, 0.09, 0.36, dark, verts=6)
        # Twin crimson greatswords held downward at sides
        add_box((sx * 0.55, -0.12, 0.70), (0.10, 0.04, 1.10), sword, bevel=0.02, rot=(0.15, 0, sx * 0.12))
        add_box((sx * 0.55, -0.10, 1.28), (0.26, 0.06, 0.06), gold)
    export_glb("blood_lord")


def build_astral_emperor():
    reset_scene()
    def star_pat(u, v):
        # Starry indigo-gold cosmic robe
        star = 1.0 if math.sin(u * 80.0) * math.sin(v * 76.0) > 0.90 else 0.0
        neb = math.sin(u * 12.0 + math.cos(v * 9.0) * 2.0) * math.sin(v * 15.0) * 0.5 + 0.5
        return (0.10 + 0.20 * neb + star, 0.08 + 0.12 * neb + star, 0.30 + 0.30 * neb + star)
    robe = make_tex_mat("AstralRobe", star_pat, roughness=0.4, metallic=0.3, emit_strength=0.5)
    gold = make_mat("AstralGold", (1.0, 0.82, 0.22, 1.0), roughness=0.2, metallic=0.9, emit_rgba=(1.0, 0.75, 0.10, 1.0), emit_strength=0.8)
    core = make_mat("StarCore", (1.0, 0.95, 0.70, 1.0), emit_rgba=(1.0, 0.90, 0.55, 1.0), emit_strength=3.2)
    add_cyl((0, 0, 0.75), 0.55, 0.28, 1.35, robe, verts=10)
    add_sphere((0, 0, 1.62), 0.26, robe, segs=10)
    add_ico((0, -0.26, 1.10), 0.17, core, subdiv=1)
    # Golden sun-halo crown
    add_torus((0, 0.02, 1.95), 0.30, 0.035, gold, rot=(0.25, 0, 0))
    for i in range(6):
        a = i * math.pi / 3
        add_cyl((math.cos(a) * 0.30, math.sin(a) * 0.30, 2.05), 0.045, 0.005, 0.22, gold,
                rot=(-math.sin(a) * 0.3, math.cos(a) * 0.3, 0), verts=4)
    for sx in (-1, 1):
        add_sphere((sx * 0.10, -0.22, 1.64), 0.05, core, segs=8)
        add_cyl((sx * 0.18, 0, 0.18), 0.10, 0.09, 0.36, gold, verts=6)
    # 2 tilted golden astral rings orbiting the body
    add_torus((0, 0, 1.05), 0.85, 0.03, gold, rot=(0.5, 0.3, 0))
    add_torus((0, 0, 1.05), 0.95, 0.025, gold, rot=(-0.4, -0.5, 0.6))
    export_glb("astral_emperor")


if __name__ == "__main__":
    build_wall_pillar()
    build_skeleton()
    build_spider()
    build_imp()
    build_fire_elemental()
    build_lava_brute()
    build_ice_golem()
    build_frost_wisp()
    build_spore_spitter()
    build_thorn_stalker()
    build_void_eye()
    build_bone_king()
    build_magma_golem()
    build_ice_titan()
    build_thorn_queen()
    build_void_overlord()
    build_ember_mage()
    build_magma_bomber()
    build_cryo_archer()
    build_blizzard_orb()
    build_vine_lancer()
    build_void_weaver()
    build_shadow_dasher()
    build_void_assassin()
    build_sand_pharaoh()
    build_plague_hydra()
    build_storm_warden()
    build_blood_lord()
    build_astral_emperor()
    print("ALL 29 BLENDER GLB ASSETS GENERATED SUCCESSFULLY!")
