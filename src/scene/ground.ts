import * as THREE from "three";

export function makeGroundShadow(parent: THREE.Object3D, radius: number) {
  const mesh = new THREE.Mesh(
    new THREE.CircleGeometry(radius, 40),
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { uA: { value: 0 } },
      vertexShader: "varying vec2 v; void main(){ v=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }",
      fragmentShader:
        "uniform float uA; varying vec2 v; void main(){ gl_FragColor=vec4(.02,.04,.09,smoothstep(1.,.1,length(v))*.65*uA); }",
    }),
  );
  parent.add(mesh);
  return mesh;
}

export function restingHeight(object: THREE.Object3D, radius: number) {
  let rest = 0;
  const p = new THREE.Vector3();
  object.updateMatrixWorld(true);
  object.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    const points = o.geometry.getAttribute("position");
    for (let n = 0; n < points.count; n++) {
      p.fromBufferAttribute(points, n).applyMatrix4(o.matrixWorld);
      const across = p.x * p.x + p.y * p.y;
      if (across < radius * radius) rest = Math.max(rest, Math.sqrt(radius * radius - across) - p.z);
    }
  });
  return rest;
}
