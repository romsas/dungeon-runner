import math
import bpy

bpy.ops.wm.read_factory_settings(use_empty=True)

def make_mat(name, hex_col, rough=0.65, metal=0.0, emit_hex=None, emit_str=0.0):
    m = bpy.data.materials.new(name=name)
    m.use_nodes = True
    bsdf = m.node_tree.nodes.get("Principled BSDF")
    c = int(hex_col.lstrip("#"), 16)
    r, g, b = ((c >> 16) & 255) / 255.0, ((c >> 8) & 255) / 255.0, (c & 255) / 255.0
    # sRGB to linear approx
    bsdf.inputs["Base Color"].default_value = (r ** 2.2, g ** 2.2, b ** 2.2, 1.0)
    bsdf.inputs["Roughness"].default_value = rough
    bsdf.inputs["Metallic"].default_value = metal
    if emit_hex and emit_str > 0.0:
        ec = int(emit_hex.lstrip("#"), 16)
        er, eg, eb = ((ec >> 16) & 255) / 255.0, ((ec >> 8) & 255) / 255.0, (ec & 255) / 255.0
        bsdf.inputs["Emission Color"].default_value = (er ** 2.2, eg ** 2.2, eb ** 2.2, 1.0)
        bsdf.inputs["Emission Strength"].default_value = emit_str
    return m

m_tunic   = make_mat("Tunic",   "#283593", 0.58)
m_cloak   = make_mat("Cloak",   "#1a237e", 0.65)
m_gold    = make_mat("Gold",    "#ffd54f", 0.28, 0.85)
m_leather = make_mat("Leather", "#4e342e", 0.72)
m_skin    = make_mat("Skin",    "#ffdbac", 0.65)
m_shadow  = make_mat("HoodIn",  "#0d1024", 0.90)
m_wood    = make_mat("BowWood", "#6d4c41", 0.45)
m_cyan    = make_mat("Energy",  "#00e5ff", 0.15, 0.1, "#00e5ff", 2.4)
m_fletch  = make_mat("Fletch",  "#ef5350", 0.50)

def assign(obj, mat):
    obj.data.materials.clear()
    obj.data.materials.append(mat)
    return obj

def cyl(name, r1, r2, h, loc, rot=(0, 0, 0), segs=10, mat=None):
    bpy.ops.mesh.primitive_cone_add(vertices=segs, radius1=r1, radius2=r2, depth=h, location=loc, rotation=rot)
    o = bpy.context.active_object
    o.name = name
    return assign(o, mat) if mat else o

def box(name, sx, sy, sz, loc, rot=(0, 0, 0), mat=None):
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=loc, rotation=rot)
    o = bpy.context.active_object
    o.name = name
    o.scale = (sx, sy, sz)
    return assign(o, mat) if mat else o

def sph(name, r, loc, scale=(1, 1, 1), segs=12, mat=None):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=segs, ring_count=8, radius=r, location=loc)
    o = bpy.context.active_object
    o.name = name
    o.scale = scale
    return assign(o, mat) if mat else o

# Facing +Y in Blender (-> +Z in glTF/Three.js), total height ~1.55, feet at Z=0
# 1. Boots & Legs
for sx in (-0.14, 0.14):
    cyl(f"Boot_{sx}", 0.095, 0.08, 0.34, (sx, 0.0, 0.17), mat=m_leather)
    box(f"Foot_{sx}", 0.14, 0.24, 0.10, (sx, 0.05, 0.05), mat=m_leather)
    cyl(f"Leg_{sx}", 0.085, 0.095, 0.28, (sx, 0.0, 0.44), mat=m_cloak)

# 2. Ranger Tunic, Belt & Gold Buckle
cyl("TunicSkirt", 0.29, 0.20, 0.34, (0, 0, 0.62), segs=10, mat=m_tunic)
cyl("Torso", 0.21, 0.25, 0.44, (0, 0, 0.94), segs=10, mat=m_tunic)
cyl("Belt", 0.235, 0.235, 0.08, (0, 0, 0.74), segs=12, mat=m_leather)
box("Buckle", 0.11, 0.06, 0.09, (0, 0.22, 0.74), mat=m_gold)

# Shoulder Pauldrons with Gold Trim
for sx in (-0.27, 0.27):
    sph(f"Pauldron_{sx}", 0.13, (sx, 0.0, 1.12), scale=(1.1, 1.0, 0.75), mat=m_cloak)
    cyl(f"PauldronTrim_{sx}", 0.135, 0.125, 0.03, (sx, 0.0, 1.08), segs=10, mat=m_gold)

# 3. Flowing Ranger Cape (back -Y)
box("Cape", 0.44, 0.06, 0.88, (0, -0.22, 0.68), rot=(0.18, 0, 0), mat=m_cloak)
box("CapeTrim", 0.45, 0.07, 0.05, (0, -0.30, 0.27), rot=(0.18, 0, 0), mat=m_gold)

# 4. Hooded Head + Glowing Eyes
sph("FaceShadow", 0.18, (0, 0.02, 1.32), mat=m_shadow)
sph("HoodMain", 0.23, (0, -0.02, 1.34), scale=(1.05, 1.12, 1.08), mat=m_cloak)
cyl("HoodTip", 0.17, 0.02, 0.32, (0, -0.18, 1.44), rot=(-1.1, 0, 0), segs=8, mat=m_cloak)
cyl("HoodTrim", 0.21, 0.21, 0.04, (0, 0.07, 1.33), rot=(1.35, 0, 0), segs=12, mat=m_gold)
for sx in (-0.065, 0.065):
    sph(f"Eye_{sx}", 0.032, (sx, 0.18, 1.33), segs=8, mat=m_cyan)

# 5. Quiver + Arrows on Back
cyl("Quiver", 0.085, 0.10, 0.56, (-0.12, -0.22, 0.96), rot=(0.12, 0.38, 0), segs=8, mat=m_leather)
for i, off in enumerate((-0.03, 0.0, 0.03)):
    cyl(f"QArrow_{i}", 0.015, 0.015, 0.20, (-0.22 + off, -0.25, 1.28), rot=(0.12, 0.38, 0), segs=6, mat=m_fletch)

# 6. Arms + Glowing Energy Recurve Bow (held forward +Y!)
cyl("ArmR", 0.065, 0.06, 0.46, (0.24, 0.22, 0.96), rot=(1.45, 0, -0.15), segs=8, mat=m_tunic)
sph("HandR", 0.065, (0.22, 0.44, 0.96), segs=8, mat=m_skin)
cyl("ArmL", 0.065, 0.06, 0.40, (-0.20, 0.18, 0.96), rot=(1.45, 0, 0.48), segs=8, mat=m_tunic)
sph("HandL", 0.065, (-0.05, 0.32, 0.96), segs=8, mat=m_skin)

# Energy Recurve Bow (vertical at right hand, curved slightly back)
cyl("BowGrip", 0.032, 0.032, 0.24, (0.20, 0.48, 0.96), segs=8, mat=m_gold)
cyl("BowLimbUp", 0.032, 0.020, 0.44, (0.20, 0.42, 1.24), rot=(0.35, 0, 0), segs=8, mat=m_wood)
cyl("BowLimbDn", 0.032, 0.020, 0.44, (0.20, 0.42, 0.68), rot=(-0.35, 0, 0), segs=8, mat=m_wood)
cyl("BowTipUp", 0.024, 0.012, 0.20, (0.20, 0.36, 1.48), rot=(-0.2, 0, 0), segs=8, mat=m_cyan)
cyl("BowTipDn", 0.024, 0.012, 0.20, (0.20, 0.36, 0.44), rot=(0.2, 0, 0), segs=8, mat=m_cyan)
cyl("BowString", 0.008, 0.008, 1.04, (0.20, 0.32, 0.96), segs=6, mat=m_cyan)

# Notched Glowing Arrow
cyl("ArrowShaft", 0.018, 0.018, 0.66, (0.14, 0.56, 0.96), rot=(math.pi / 2, 0, 0), segs=6, mat=m_wood)
cyl("ArrowTip", 0.042, 0.0, 0.16, (0.14, 0.92, 0.96), rot=(math.pi / 2, 0, 0), segs=6, mat=m_cyan)

# Export GLB
out_path = r"D:\inkling-lab\dungeon-runner\assets\player_archer.glb"
bpy.ops.export_scene.gltf(filepath=out_path, export_format='GLB', export_apply=True)
print("EXPORTED_HERO_OK")
