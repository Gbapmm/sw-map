precision highp float;
uniform vec2 c;uniform float r,rot,sd,kind,ring,oc;uniform vec3 a0,a1,a2,a3,at;
float h(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fb(vec3 p){float s=0.,a=.5;for(int i=0;i<8;i++){if(float(i)>=oc)break;s+=a*n3(p);p=p*2.03+vec3(1.7,9.2,3.1);a*=.5;}return s;}
float rid(vec3 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*(1.-abs(2.*n3(p)-1.));p=p*2.1+4.3;a*=.5;}return s;}
bool K(float k){return abs(kind-k)<.5;}
float hgt(vec3 p){return fb(p*2.1+sd+.6*fb(p*2.7+sd*2.));}
vec3 ramp(float v){v=clamp(v,0.,1.)*3.;return v<1.?mix(a0,a1,smoothstep(0.,1.,v)):v<2.?mix(a1,a2,smoothstep(0.,1.,v-1.)):mix(a2,a3,smoothstep(0.,1.,v-2.));}
void main(){
 vec2 u=(gl_FragCoord.xy-c)/r;float q=length(u),px=1.5/r;vec3 L=normalize(vec3(-.58,.5,.62));vec4 o=vec4(0);
 if(q<1.+px){
  vec3 N=vec3(u,sqrt(max(0.,1.-q*q)));
  mat2 T=mat2(.94,.34,-.34,.94);vec3 p=N;p.xy=T*p.xy;float C=cos(rot),S=sin(rot);p=vec3(C*p.x-S*p.z,p.y,S*p.x+C*p.z);
  vec3 l=L;l.xy=T*l.xy;l=vec3(C*l.x-S*l.z,l.y,S*l.x+C*l.z);
  vec3 col,em=vec3(0);float d=dot(N,L),sp=0.,bump=0.,cl=0.;
  if(K(4.)){float w=fb(vec3(p.x*2.,p.y*5.,p.z*2.)+sd);float b=p.y*7.+w*2.4;col=ramp(.5+.5*sin(b)*(.65+.35*sin(b*2.7+1.)));col*=.86+.3*fb(vec3(p.x*4.,p.y*26.,p.z*4.));}
  else{
   float v=hgt(p),v2=hgt(p+l*.035);bump=(v-v2)*5.;float e=smoothstep(.3,.72,v);
   if(K(1.)){float m=smoothstep(.5,.525,v);col=mix(mix(a0,a1,smoothstep(.3,.51,v)),mix(a2,a3,smoothstep(.56,.72,v)),m);sp=1.-m;bump*=m;cl=.95;}
   else if(K(2.)){float t=n3(p*24.+7.),f=rid(p*4.5+sd),g=rid(p*13.+sd),fd=smoothstep(.09,.02,px);col=ramp(e*.8+.25*t)*(.62+.5*g);col=mix(col,vec3(.34,.33,.34),smoothstep(.8,.9,f)*.7);float w=smoothstep(.6,.85,n3(p*52.))*smoothstep(.42,.62,fb(p*5.+3.))*fd;em=vec3(1.,.7,.36)*(w*.9+smoothstep(.72,.93,g)*.45*(.4+fd*.6)+smoothstep(.8,.95,f)*.9);bump*=.4;cl=.35;}
   else if(K(3.)){float f=rid(p*2.6+sd);col=ramp(.35+e*.65)*(.75+.4*fb(p*14.));float k=smoothstep(.74,.86,f);em=mix(vec3(.9,.16,.02),vec3(1.,.72,.2),smoothstep(.8,.92,f))*k*1.5;}
   else if(K(5.)){float f=rid(p*3.+sd);col=mix(ramp(.3+e*.6),a0,smoothstep(.72,.86,f)*.7);sp=.25;cl=.4;}
   else if(K(6.)){col=ramp(.05+e*.35);sp=.5;bump*=.3;cl=1.5;}
   else if(K(7.)){float m=smoothstep(.6,.63,v);col=mix(mix(a0,a1,smoothstep(.36,.62,v)),mix(a2,a3,smoothstep(.65,.7,v)),m);sp=1.-m;bump*=m;cl=.7;}
   else if(K(8.)){float f=fb(vec3(p.x*3.,p.y*16.+4.*fb(p*3.+sd),p.z*3.));col=ramp(e)*(.82+.36*f);cl=.12;}
   else if(K(9.)){col=ramp(e)*(.7+.6*fb(p*9.));bump*=1.7;}
   else{float m=smoothstep(.40,.42,v);col=mix(a0,mix(a1,mix(a2,a3,smoothstep(.55,.75,v)),smoothstep(.42,.62,v)),m)*(.8+.4*fb(p*12.));sp=(1.-m)*.8;cl=.75;}
   if(K(1.)||K(0.)&&sd<40.)col=mix(col,vec3(.92,.95,.97),smoothstep(.83,.9,abs(p.y)+.12*(v-.5)));
  }
  float li=smoothstep(-.12,1.,d+bump*.55*step(-.1,d));
  vec3 H=normalize(L+vec3(0,0,1));
  if(cl>0.){float w=fb(vec3(p.x,p.y*1.6,p.z)*2.6+sd+9.+vec3(rot*.12,0,0)+.9*fb(p*4.+sd));float k=smoothstep(.56-.1*max(0.,cl-1.),.74,w)*min(1.,cl);col=mix(col,vec3(.97,.97,.95),k*.92);sp*=1.-k;li=mix(li,smoothstep(-.12,1.,d),k);em*=1.-k*.6;}
  col=col*(li*1.35+.025)+vec3(1.,.93,.8)*sp*pow(max(0.,dot(N,H)),50.)*.75*step(0.,d);
  col+=em*(K(3.)?1.-.45*li:1.-smoothstep(-.1,.32,d));
  float f=pow(1.-N.z,2.6);col=mix(col,at*1.15,f*.8*smoothstep(-.25,.7,d));
  float al=1.-smoothstep(1.-px,1.+px*.2,q);o=vec4(min(col,1.)*al,al);}
 if(q>1.-px){float g=exp(-(q-1.)*13.)*smoothstep(-.35,.8,dot(normalize(u),normalize(L.xy)))*.6*smoothstep(1.4,1.15,q);vec4 k=vec4(at*g,g*.35);o=o+k*(1.-o.a);}
 if(ring>.5){vec2 w=mat2(.95,.3,-.3,.95)*u;float e=length(vec2(w.x,w.y/.26));float i0=ring>2.5?1.22:ring>1.5?1.3:1.38,m=smoothstep(i0,i0+px*2.,e)*smoothstep(1.52+px*2.,1.52,e);if(q<1.&&w.y>0.)m=0.;float s=.55+.45*step(.35,fract(atan(w.y/.26,w.x)*14.));vec3 kc=vec3(.74,.77,.8);if(ring>2.5){s=.55+.6*n3(vec3(e*38.,1.,2.));kc=vec3(.72,.68,.6);}else if(ring>1.5){vec2 a=vec2(w.x,w.y/.26);s=.8+.5*n3(vec3(a*30.,5.));m*=smoothstep(.5,.62,n3(vec3(a*22.,9.)));kc=vec3(.62,.56,.48);}vec3 k=kc*s*(w.x<.0?1.:.6);o=mix(o,vec4(k,1.),m*.95);}
 gl_FragColor=o;}
