import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { coat, makeClay, type Finish } from "../clay";
import type { Field, Point } from "../sculpt";

export interface Joint<Name extends string> {
  parent?: Name;
  at: Point;
  turn?: Point;
}

export type Pull<Name extends string> = [bone: Name, weight: number][];
type Holder<Name extends string> = Name | ((x: number, y: number, z: number) => Pull<Name>);

export class Puppet<Name extends string> {
  readonly bones = {} as Record<Name, THREE.Bone>;
  private readonly names: Name[];
  private readonly parts: THREE.BufferGeometry[] = [];

  constructor(
    joints: Record<Name, Joint<Name>>,
    private readonly body: Field,
  ) {
    this.names = Object.keys(joints) as Name[];
    for (const name of this.names) {
      const { parent, at, turn } = joints[name];
      const bone = new THREE.Bone();
      bone.position.set(...at);
      if (turn) bone.rotation.set(...turn);
      if (parent) this.bones[parent].add(bone);
      this.bones[name] = bone;
    }
    this.bones[this.names[0]].updateMatrixWorld(true);
  }

  dress(geometry: THREE.BufferGeometry, finish: Finish, holder: Holder<Name>, space?: Name) {
    const { position } = geometry.attributes;
    const { count } = position;
    const skinIndex = new Uint8Array(count * 4);
    const skinWeight = new Float32Array(count * 4);
    for (let i = 0; i < count; i++) {
      const pull: Pull<Name> =
        typeof holder === "string" ? [[holder, 1]] : holder(position.getX(i), position.getY(i), position.getZ(i));
      pull.forEach(([name, weight], slot) => {
        skinIndex[i * 4 + slot] = this.names.indexOf(name);
        skinWeight[i * 4 + slot] = weight;
      });
    }
    if (space) geometry.applyMatrix4(this.bones[space].matrixWorld);
    const part = coat(geometry, finish, this.body);
    part.setAttribute("skinIndex", new THREE.BufferAttribute(skinIndex, 4));
    part.setAttribute("skinWeight", new THREE.BufferAttribute(skinWeight, 4));
    this.parts.push(part);
  }

  sew(reach: number) {
    const mesh = new THREE.SkinnedMesh(mergeGeometries(this.parts), makeClay());
    this.parts.length = 0;
    mesh.add(this.bones[this.names[0]]);
    mesh.bind(new THREE.Skeleton(this.names.map((name) => this.bones[name])), new THREE.Matrix4());
    mesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(), reach);
    mesh.castShadow = mesh.receiveShadow = true;
    return mesh;
  }
}
