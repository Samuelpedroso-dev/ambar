import * as T from 'three';
export const RUIDO=`float hh(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float rd(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(hh(i),hh(i+vec3(1.,0.,0.)),f.x),mix(hh(i+vec3(0.,1.,0.)),hh(i+vec3(1.,1.,0.)),f.x),f.y),mix(mix(hh(i+vec3(0.,0.,1.)),hh(i+vec3(1.,0.,1.)),f.x),mix(hh(i+vec3(0.,1.,1.)),hh(i+vec3(1.,1.,1.)),f.x),f.y),f.z);}
float fb(vec3 p){return rd(p)*.55+rd(p*2.03+7.1)*.28+rd(p*4.1+3.7)*.17;}
`;
// Ruído em JS para esculpir geometria
const h=(x,y,z)=>{const s=Math.sin(x*127.1+y*311.7+z*74.7)*43758.5453;return s-Math.floor(s)},s3=t=>t*t*(3-2*t),mi=(a,b,t)=>a+(b-a)*t;
export function rd(x,y,z){const X=Math.floor(x),Y=Math.floor(y),Z=Math.floor(z),a=s3(x-X),b=s3(y-Y),c=s3(z-Z),q=(i,j,k)=>h(X+i,Y+j,Z+k);return mi(mi(mi(q(0,0,0),q(1,0,0),a),mi(q(0,1,0),q(1,1,0),a),b),mi(mi(q(0,0,1),q(1,0,1),a),mi(q(0,1,1),q(1,1,1),a),b),c)}
export const fb=(x,y,z)=>rd(x,y,z)*.55+rd(x*2.03+7,y*2.03,z*2.03)*.28+rd(x*4.1,y*4.1+3,z*4.1)*.17;

// Âmbar: transmissão real mais translucidez iluminada por trás
export function ambar(o={}){
  const u={uLuzV:{value:new T.Vector3(0,0,-5)},uF:{value:1},uCorA:{value:new T.Color('#ff7413')},uFrente:{value:.0}};
  const m=new T.MeshPhysicalMaterial({color:'#fff0d8',roughness:.045,transmission:1,ior:1.54,thickness:.62,attenuationColor:new T.Color('#ffa03a'),attenuationDistance:.62,envMapIntensity:.7,specularIntensity:1,...o});
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,u);s.vertexShader='varying vec3 vP;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvP=position;');
   s.fragmentShader='varying vec3 vP;uniform vec3 uLuzV,uCorA;uniform float uF,uFrente;\n'+RUIDO+s.fragmentShader
   .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
    {vec3 q=vP*3.1;float e=.09,n0=fb(q);vec3 gr=vec3(fb(q+vec3(e,0.,0.)),fb(q+vec3(0.,e,0.)),fb(q+vec3(0.,0.,e)))-n0;normal=normalize(normal-gr*.55);}`)
   .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
    {vec3 V=normalize(vViewPosition),L=normalize(uLuzV+vViewPosition);float vei=fb(vP*vec3(1.6,3.4,1.6)+fb(vP*2.)*1.6);float dentro=smoothstep(.2,.8,vei);
     float tr=pow(clamp(dot(V,-normalize(L+normal*.42)),0.,1.),2.6);float bor=pow(1.-clamp(dot(V,normal),0.,1.),2.2);
     totalEmissiveRadiance+=uCorA*uF*(tr*(.16+.5*dentro)+bor*clamp(dot(L,-V)*.6+.4,0.,1.)*.32);totalEmissiveRadiance+=uCorA*uFrente*(.25+.6*dentro)*(.35+.65*bor);}`)};
  return{m,u};
}
