// An ideal in-line slider crank, with position measured from top dead center.
export function crankReference({radius,rod,rpm,angleDegrees}) {
  if (![radius,rod,rpm,angleDegrees].every(Number.isFinite) || radius <= 0 || rod <= radius || rpm < 0)
    throw new RangeError('Expected finite radius > 0, rod > radius, and rpm >= 0');
  const a=angleDegrees*Math.PI/180, s=Math.sin(a), c=Math.cos(a);
  const q=Math.sqrt(rod*rod-radius*radius*s*s), omega=rpm*2*Math.PI/60;
  return {position:radius+rod-(radius*c+q),velocity:omega*(radius*s+radius*radius*s*c/q),stroke:2*radius};
}
