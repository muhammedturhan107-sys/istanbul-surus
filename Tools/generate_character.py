import bpy, math
from mathutils import Vector
from pathlib import Path
out=Path("Generated/Istanbul/Characters"); out.mkdir(parents=True,exist_ok=True)
bpy.ops.object.select_all(action="SELECT"); bpy.ops.object.delete(use_global=False)
# Materials: intentionally stylized-realistic neutral outfit; all source geometry is original.
def mat(name,color,metal=0.0,rough=.55):
 m=bpy.data.materials.new(name); m.diffuse_color=(*color,1); m.use_nodes=True
 p=m.node_tree.nodes.get("Principled BSDF"); p.inputs["Base Color"].default_value=(*color,1); p.inputs["Metallic"].default_value=metal; p.inputs["Roughness"].default_value=rough
 return m
skin=mat("Skin_WarmNeutral",(0.56,.34,.23)); jacket=mat("Jacket_DeepNavy",(.025,.065,.12)); pants=mat("Trousers_Charcoal",(.055,.065,.075)); shoes=mat("Shoes_Leather",(.025,.02,.018)); shirt=mat("Shirt_Light",(.72,.7,.63))
# Rig
arm=bpy.data.armatures.new("PUYNA_Humanoid_Rig"); rig=bpy.data.objects.new("PUYNA_Humanoid",arm); bpy.context.collection.objects.link(rig); bpy.context.view_layer.objects.active=rig; rig.select_set(True)
bpy.ops.object.mode_set(mode="EDIT")
bones={}
def bone(name,head,tail,parent=None):
 b=arm.edit_bones.new(name); b.head=head; b.tail=tail
 if parent: b.parent=arm.edit_bones[parent]
 bones[name]=b
bone("root",(0,0,0),(0,0,.12))
bone("pelvis",(0,0,.92),(0,0,1.12),"root")
bone("spine",(0,0,1.05),(0,0,1.48),"pelvis")
bone("chest",(0,0,1.42),(0,0,1.68),"spine")
bone("neck",(0,0,1.68),(0,0,1.79),"chest")
bone("head",(0,0,1.79),(0,0,2.02),"neck")
for side,sgn in [("L",-1),("R",1)]:
 bone("upper_arm."+side,(sgn*.2,0,1.58),(sgn*.43,0,1.34),"chest")
 bone("forearm."+side,(sgn*.43,0,1.34),(sgn*.55,0,1.08),"upper_arm."+side)
 bone("hand."+side,(sgn*.55,0,1.08),(sgn*.58,0,.99),"forearm."+side)
 bone("thigh."+side,(sgn*.105,0,.98),(sgn*.12,0,.55),"pelvis")
 bone("calf."+side,(sgn*.12,0,.55),(sgn*.12,0,.13),"thigh."+side)
 bone("foot."+side,(sgn*.12,0,.13),(sgn*.12,-.19,.08),"calf."+side)
bpy.ops.object.mode_set(mode="OBJECT")
parts=[]
def ellipsoid(name,loc,scale,material,bone_name):
 bpy.ops.mesh.primitive_uv_sphere_add(segments=20,ring_count=12,location=loc); o=bpy.context.object; o.name=name; o.scale=scale; bpy.ops.object.transform_apply(location=False,rotation=False,scale=True); o.data.materials.append(material); o["weight_bone"]=bone_name; parts.append(o)
def capsule(name,a,b,r,material,bone_name):
 mid=(Vector(a)+Vector(b))/2; vec=Vector(b)-Vector(a)
 bpy.ops.mesh.primitive_uv_sphere_add(segments=16,ring_count=10,location=mid); o=bpy.context.object; o.name=name; o.scale=(r,r,vec.length/2+r); o.rotation_mode="QUATERNION"; o.rotation_quaternion=Vector((0,0,1)).rotation_difference(vec.normalized()); bpy.ops.object.transform_apply(location=False,rotation=False,scale=True); o.data.materials.append(material); o["weight_bone"]=bone_name; parts.append(o)
ellipsoid("Pelvis",(0,0,1.0),(.19,.12,.16),pants,"pelvis")
ellipsoid("Torso",(0,0,1.42),(.25,.14,.32),jacket,"spine")
ellipsoid("ShirtFront",(0,-.105,1.46),(.13,.035,.23),shirt,"chest")
ellipsoid("Head",(0,0,1.83),(.13,.12,.18),skin,"head")
ellipsoid("Hair",(0,.015,1.95),(.135,.125,.075),pants,"head")
ellipsoid("Neck",(0,0,1.7),(.06,.06,.09),skin,"neck")
for s,sgn in [("L",-1),("R",1)]:
 capsule("UpperArm_"+s,(sgn*.22,0,1.57),(sgn*.43,0,1.34),.085,jacket,"upper_arm."+s)
 capsule("Forearm_"+s,(sgn*.43,0,1.34),(sgn*.55,0,1.09),.066,jacket,"forearm."+s)
 ellipsoid("Hand_"+s,(sgn*.57,0,1.04),(.055,.05,.075),skin,"hand."+s)
 capsule("Thigh_"+s,(sgn*.105,0,.98),(sgn*.12,0,.55),.095,pants,"thigh."+s)
 capsule("Calf_"+s,(sgn*.12,0,.55),(sgn*.12,0,.13),.065,pants,"calf."+s)
 ellipsoid("Shoe_"+s,(sgn*.12,-.075,.09),(.075,.15,.055),shoes,"foot."+s)
# Join mesh objects, preserve material slots, assign per-part rigid weights to rig bones.
bpy.ops.object.select_all(action="DESELECT")
for o in parts: o.select_set(True)
bpy.context.view_layer.objects.active=parts[0]; bpy.ops.object.join()
mesh=bpy.context.object; mesh.name="SK_Puyna_Explorer"
for b in arm.bones: mesh.vertex_groups.new(name=b.name)
# Joined mesh retains polygons grouped by material but vertices from each source are contiguous; use stored per-object source ranges via object origin is not reliable.
# Assign each vertex to nearest bone head/tail segment for a robust deterministic rigid skin.
for v in mesh.data.vertices:
 p=mesh.matrix_world @ v.co
 best=None; bestd=1e9
 for b in arm.bones:
  a=rig.matrix_world @ b.head_local; z=rig.matrix_world @ b.tail_local; ab=z-a
  t=max(0,min(1,(p-a).dot(ab)/(ab.length_squared or 1)))
  d=(p-(a+t*ab)).length
  if d<bestd: bestd=d; best=b.name
 mesh.vertex_groups[best].add([v.index],1.0,"REPLACE")
mod=mesh.modifiers.new("Armature","ARMATURE"); mod.object=rig
mesh.parent=rig
# Actions: idle, walk, run using looping pose keys.
def action(name,frames,amplitude):
 rig.animation_data_create(); rig.animation_data.action=bpy.data.actions.new(name)
 bpy.context.view_layer.objects.active=rig; rig.select_set(True); bpy.ops.object.mode_set(mode="POSE")
 for pb in rig.pose.bones: pb.rotation_mode="XYZ"
 for frame,phase in frames:
  for side,sgn in [("L",1),("R",-1)]:
   for part,scale in [("upper_arm",.65),("forearm",.2),("thigh",1.0),("calf",.25)]:
    pb=rig.pose.bones.get(part+"."+side)
    if pb:
     pb.rotation_euler.x=math.sin(phase+(0 if side=="L" else math.pi))*amplitude*scale
     pb.keyframe_insert(data_path="rotation_euler",frame=frame,group=pb.name)
  spine=rig.pose.bones.get("spine")
  if spine: spine.rotation_euler.y=math.sin(phase*2)*amplitude*.04; spine.keyframe_insert(data_path="rotation_euler",frame=frame)
 bpy.ops.object.mode_set(mode="OBJECT")
 act=rig.animation_data.action
 if act: act.name=name
 for fc in act.fcurves:
  for kp in fc.keyframe_points: kp.interpolation="BEZIER"
  fc.modifiers.new("CYCLES")
action("A_Idle",[(1,0),(16,math.pi),(31,2*math.pi)],.025)
action("A_Walk",[(1,0),(9,math.pi),(17,2*math.pi)],.55)
action("A_Run",[(1,0),(6,math.pi),(11,2*math.pi)],.95)
# Export FBX; actions included as separate takes where supported by Blender exporter.
bpy.ops.object.select_all(action="DESELECT"); rig.select_set(True); mesh.select_set(True); bpy.context.view_layer.objects.active=rig
bpy.ops.export_scene.fbx(filepath=str(out/"SK_Puyna_Explorer.fbx"),use_selection=True,object_types={"ARMATURE","MESH"},apply_scale_options="FBX_SCALE_ALL",bake_anim=True,add_leaf_bones=False)
(out/"ASSET-README.txt").write_text("Original procedural humanoid starter asset. Includes a weighted armature and idle/walk/run animation actions. Stylized game-ready base mesh, not a photoreal human. Import into Unreal and verify skeleton/action take separation, materials, scale and Android performance.\n",encoding="utf-8")
print("Exported",out/"SK_Puyna_Explorer.fbx")
