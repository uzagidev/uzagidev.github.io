import * as THREE from "three";

const makeShade = (strength: number) =>
  new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { uA: { value: strength } },
    vertexShader: `varying vec2 v; void main(){ v=uv*2.-1.; vec4 p=vec4(position,1.);
      #ifdef USE_INSTANCING
        p=instanceMatrix*p;
      #endif
      gl_Position=projectionMatrix*modelViewMatrix*p; }`,
    fragmentShader:
      "uniform float uA; varying vec2 v; void main(){ gl_FragColor=vec4(.02,.04,.09,smoothstep(1.,.1,length(v))*.65*uA); }",
  });

export function makeGroundShadow(parent: THREE.Object3D, radius: number) {
  const mesh = new THREE.Mesh(new THREE.CircleGeometry(radius, 40), makeShade(0));
  parent.add(mesh);
  return mesh;
}

export function makeGroundShadows(parent: THREE.Object3D, count: number) {
  const mesh = new THREE.InstancedMesh(new THREE.CircleGeometry(1, 32).rotateX(-Math.PI / 2), makeShade(0.75), count);
  mesh.frustumCulled = false;
  parent.add(mesh);
  return mesh;
}
