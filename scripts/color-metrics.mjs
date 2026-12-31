// Independent sRGB D65 conversion for checking model-reported mean color errors.
export function linear(v) { const x=v/255; return x<=0.04045?x/12.92:((x+0.055)/1.055)**2.4; }
export function okLab(r,g,b) {
 r=linear(r);g=linear(g);b=linear(b);
 const l=Math.cbrt(.4122214708*r+.5363325363*g+.0514459929*b);
 const m=Math.cbrt(.2119034982*r+.6806995451*g+.1073969566*b);
 const s=Math.cbrt(.0883024619*r+.2817188376*g+.6299787005*b);
 return [.2104542553*l+.793617785*m-.0040720468*s,1.9779984951*l-2.428592205*m+.4505937099*s,.0259040371*l+.7827717662*m-.808675766*s];
}
export function cieLab(r,g,b) {
 r=linear(r);g=linear(g);b=linear(b);
 const xyz=[(.4124564*r+.3575761*g+.1804375*b)/.95047,(.2126729*r+.7151522*g+.072175*b),(.0193339*r+.119192*g+.9503041*b)/1.08883];
 const epsilon=216/24389,kappa=24389/27;
 const [x,y,z]=xyz.map(t=>t>epsilon?Math.cbrt(t):(kappa*t+16)/116);
 return [116*y-16,500*(x-y),200*(y-z)];
}
export function distance(a,b){return Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])}
