// Lit card material: takes the scene tint, a soft cast shadow and the lamps. Form shade and rim are painted by the rig itself.
import * as THREE from "three";
import { LFB, CHAR, LAMP, LAMP_DECL } from "./shade";
export const CARD_K = { uTintK: { value: 0.75 }, uGain: { value: 1.03 }, uLampK: { value: 0.55 } };
const CARD = /* glsl */ `
vec3 tintK = mix( vec3( 1.0 ), uCharTint, uTintK );
vec3 outgoingLight = diffuseColor.rgb * uGain * ( tintK * mix( uCharShade, 1.0, sunVis ) + uLampK * lampSum( -vViewPosition, vec3( 0.0, 0.0, 1.0 ), 0.0 ) );
`;
const DECL = "#include <common>\nuniform vec3 uCharTint; uniform float uCharShade; uniform float uTintK; uniform float uGain; uniform float uLampK;\n" + LAMP_DECL;
export function cardShade(m: THREE.MeshLambertMaterial) {
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, CHAR, CARD_K, LAMP);
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", DECL).replace("#include <lights_fragment_begin>", "float sunVis = 1.0;\n" + LFB)
      .replace("vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;", CARD);
  };
  m.customProgramCacheKey = () => "kitcard1"; return m;
}
/** ground contact shadow: multiplies what is already drawn */
export const blobMaterial = (map: THREE.Texture) => new THREE.MeshBasicMaterial({ map, transparent: false, depthWrite: false, fog: false, toneMapped: false,
  blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.ZeroFactor, blendDst: THREE.SrcColorFactor, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, side: THREE.DoubleSide });
