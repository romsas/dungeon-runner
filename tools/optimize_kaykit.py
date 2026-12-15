import os
import shutil
import bpy

OUT_DIR = r"D:\inkling-lab\dungeon-runner\assets\kaykit"
os.makedirs(OUT_DIR, exist_ok=True)

KEEP_ANIMS = {
    "Idle",
    "Running_A",
    "2H_Ranged_Shoot",
    "1H_Ranged_Shoot",
    "1H_Melee_Attack_Chop",
    "Spellcast_Shoot",
}

CHAR_SRC = [
    (r"D:\inkling-lab\assets-cc0\adventurers\addons\kaykit_character_pack_adventures\Characters\gltf\Rogue_Hooded.glb", "hero_rogue.glb"),
    (r"D:\inkling-lab\assets-cc0\skeletons\addons\kaykit_character_pack_skeletons\Characters\gltf\Skeleton_Warrior.glb", "skel_warrior.glb"),
    (r"D:\inkling-lab\assets-cc0\skeletons\addons\kaykit_character_pack_skeletons\Characters\gltf\Skeleton_Mage.glb", "skel_mage.glb"),
    (r"D:\inkling-lab\assets-cc0\skeletons\addons\kaykit_character_pack_skeletons\Characters\gltf\Skeleton_Rogue.glb", "skel_rogue.glb"),
    (r"D:\inkling-lab\assets-cc0\skeletons\addons\kaykit_character_pack_skeletons\Characters\gltf\Skeleton_Minion.glb", "skel_minion.glb"),
]

for src, out_name in CHAR_SRC:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=src)
    # Remove unused animations to shrink 4.5 MB -> ~500 KB!
    for act in list(bpy.data.actions):
        if act.name not in KEEP_ANIMS:
            bpy.data.actions.remove(act)
    # Also clean NLA tracks referencing removed actions
    for obj in bpy.data.objects:
        if obj.animation_data and obj.animation_data.nla_tracks:
            for tr in list(obj.animation_data.nla_tracks):
                if tr.name not in KEEP_ANIMS:
                    obj.animation_data.nla_tracks.remove(tr)
    dst = os.path.join(OUT_DIR, out_name)
    bpy.ops.export_scene.gltf(
        filepath=dst,
        export_format='GLB',
        export_animations=True,
        export_nla_strips=True,
        export_texcoords=True,
        export_normals=True,
        export_materials='EXPORT',
    )
    print(f"OK {out_name}: {round(os.path.getsize(dst)/1024, 1)} KB")

# Copy compact sculpted Dungeon Remastered props directly
PROPS = [
    (r"D:\inkling-lab\assets-cc0\dungeon\addons\kaykit_dungeon_remastered\Assets\gltf\pillar_decorated.gltf.glb", "pillar.glb"),
    (r"D:\inkling-lab\assets-cc0\dungeon\addons\kaykit_dungeon_remastered\Assets\gltf\wall_doorway.glb", "portal_arch.glb"),
    (r"D:\inkling-lab\assets-cc0\dungeon\addons\kaykit_dungeon_remastered\Assets\gltf\torch_lit.gltf.glb", "torch.glb"),
]
for src, out_name in PROPS:
    dst = os.path.join(OUT_DIR, out_name)
    shutil.copy2(src, dst)
    print(f"COPIED {out_name}: {round(os.path.getsize(dst)/1024, 1)} KB")

print("ALL_KAYKIT_READY")
