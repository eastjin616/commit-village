import * as THREE from 'three';
export const U = {
  curve: { value: 0.0045 },
  focus: { value: 20.0 },
  time: { value: 0 },
};
export function bend<T extends THREE.Material>(mat: T): T {
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uCurve = U.curve;
    shader.uniforms.uFocus = U.focus;
    shader.vertexShader =
      'uniform float uCurve;\nuniform float uFocus;\n' +
      shader.vertexShader.replace(
        '#include <project_vertex>',
        `vec4 mvPosition = vec4( transformed, 1.0 );
      #ifdef USE_INSTANCING
        mvPosition = instanceMatrix * mvPosition;
      #endif
      mvPosition = modelViewMatrix * mvPosition;
      float cvD = max( 0.0, -mvPosition.z - uFocus );
      mvPosition.y -= uCurve * cvD * cvD;
      gl_Position = projectionMatrix * mvPosition;`,
      );
  };
  return mat;
}
