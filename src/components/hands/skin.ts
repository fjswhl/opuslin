import { ShaderMaterial } from 'three';

// The mesh stores soft occlusion, fingertip blush and dorsal coverage in
// vertex colours. Each nail has its own local [-1,1] coordinates in UV0.
export function skin() {
  return new ShaderMaterial({
    vertexColors: true,
    vertexShader: `
      #include <skinning_pars_vertex>
      varying vec3 shading;
      varying vec3 surface;
      varying vec2 nail;
      void main() {
        vec3 objectNormal = normal;
        vec3 transformed = position;
        #include <skinbase_vertex>
        #include <skinnormal_vertex>
        #include <skinning_vertex>
        surface = normalMatrix * objectNormal;
        shading = color.rgb;
        nail = uv;
        #include <project_vertex>
      }`,
    fragmentShader: `
      varying vec3 surface;
      varying vec3 shading;
      varying vec2 nail;
      void main() {
        vec3 n = normalize(surface);
        vec3 key = normalize(vec3(-.50,.52,.68));
        float diffuse = clamp((dot(n, key)+.34)/1.34,0.,1.);
        float rim = pow(max(0., 1. - n.z), 2.);
        float edge = max(0., dot(n,normalize(vec3(.8,.35,-.1))));
        float shine = pow(max(0.,dot(n,normalize(key+vec3(0.,0.,1.)))),18.);
        vec3 c = mix(vec3(.65,.34,.23),vec3(1.,.79,.65),diffuse);
        c += vec3(.16,.125,.09)*edge + .075*shine + vec3(.14,.065,.02)*rim;
        c -= shading.g*vec3(.02,.095,.083);
        c *= shading.r;
        vec2 a = abs(nail);
        float d = pow(pow(a.x,2.65)+pow(a.y,2.65),1./2.65);
        float varnish = smoothstep(.27,.54,shading.b);
        c -= vec3(.085,.095,.075)*(1.-smoothstep(.88,1.13,d))*varnish;
        vec3 lacquer = mix(vec3(.72,.40,.32),vec3(1.,.81,.74),diffuse);
        lacquer += vec3(.20,.17,.14)*shine + .18*smoothstep(.61,.79,nail.y);
        c = mix(c,lacquer,varnish*(1.-smoothstep(.78,.94,d)));
        gl_FragColor = vec4(c,1.);
      }`,
  });
}
