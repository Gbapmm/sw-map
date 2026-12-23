/* Shaders pequeños de WebGL. El de los planetas, más largo, está en planet.frag. */

/* Estrellas: cada punto se coloca con la cámara y aparece (smoothstep) a partir de cierto zoom.
   a = (x, y, profundidad, tamaño); b = (zoom al que aparece, color de cálido a frío) */
export const STAR_VERTEX_SHADER = `
attribute vec4 a;
attribute vec2 b;
uniform vec4 cam;
uniform vec4 v;
varying vec4 k;
void main(){
  vec2 p=(a.xy-cam.xy)*cam.z*(1.+a.z)*vec2(1.,.7)+v.zw;
  gl_Position=vec4(p.x/v.x*2.-1.,1.-p.y/v.y*2.,0,1);
  float z=cam.z/cam.w;
  gl_PointSize=a.w*cam.w*(.62+min(z,520.)/320.);
  float s=smoothstep(b.x*170.-40.,b.x*170.+25.,z);
  k=vec4(mix(vec3(1.,.86,.62),vec3(.72,.84,1.),b.y),s);
}
`;

export const STAR_FRAGMENT_SHADER = `
precision mediump float;
varying vec4 k;
uniform float al;
void main(){
  vec2 u=gl_PointCoord*2.-1.;
  float d=dot(u,u);
  if(d>1.)discard;
  float c=(exp(-d*9.)+.22*exp(-d*2.5)*(1.-d))*k.a*al;
  gl_FragColor=vec4(mix(k.rgb,vec3(1.),exp(-d*14.))*c,0.);
}
`;

/* Nebulosas: gas procedural que oscila en torno a una forma fija, igual en el mapa que de cerca.
   La marca NOISE se sustituye por las funciones de ruido de planet.frag (render/webgl.js). */
export const NEBULA_SHADER = `
precision highp float;
uniform vec2 c;
uniform float r,sd,tm,oc;
uniform vec3 a,b,d;
/*NOISE*/
void main(){
  vec2 u=(gl_FragCoord.xy-c)/r;
  float q=length(u);
  if(q>1.){
    gl_FragColor=vec4(0);
    return;
  }
  float an=sd*2.4;
  vec2 e=mat2(cos(an),sin(an),-sin(an),cos(an))*u;
  float el=length(e*vec2(1.,1.35));
  vec3 p=vec3(u*1.7+sd*7.,sd+.045*sin(tm)),y=vec3(0.,0.,.07*cos(tm*.7));
  vec2 w=vec2(fb(p+y),fb(p+5.2-y))-.5;
  float v=fb(p*1.35+vec3(w*2.6,0.)),f=rid(p*1.25+vec3(w*2.,0.));
  float k=smoothstep(0.,.5,v*1.5-el*.8-.03)*smoothstep(1.,.7,q);
  k*=mix(1.,.3,smoothstep(.5,.72,fb(p*2.4+9.)));
  vec3 o=mix(a,b,smoothstep(-.14,.14,w.x));
  o=mix(o,d,smoothstep(.62,.95,f)*.75);
  o+=d*exp(-el*el*8.)*.3;
  o*=.45+1.15*v;
  vec2 z=u*13.+sd*31.,i=floor(z);
  float s=h(vec3(i,3.+sd));
  vec2 j=fract(z)-.5-.3*(vec2(h(vec3(i,7.)),h(vec3(i,9.)))*2.-1.);
  float st=s>.86?exp(-dot(j,j)*260.)*smoothstep(1.,.6,q):0.;
  gl_FragColor=vec4(o*k+vec3(1.,.96,.9)*st,min(1.,k*.9+st));
}
`;
