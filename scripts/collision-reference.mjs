// One-dimensional point-mass impact at contact, with body 1 to the left of 2.
// Masses are kg, velocities m/s, momentum kg m/s and energy J.
export function collision1D({m1,m2,u1,u2,e}) {
  if (![m1,m2,u1,u2,e].every(Number.isFinite) || m1<=0 || m2<=0 || e<0 || e>1)
    throw new RangeError('Use positive masses, finite velocities and restitution from 0 to 1');
  const totalMass=m1+m2, p=m1*u1+m2*u2, center=p/totalMass;
  const energy=(v1,v2)=>0.5*m1*v1*v1+0.5*m2*v2*v2;
  const beforeEnergy=energy(u1,u2), approaching=u1>u2;
  const reducedMass=m1<m2 ? m1/(1+m1/m2) : m2/(1+m2/m1);
  const impulse=approaching ? (1+e)*(u1-u2)*reducedMass : 0;
  const v1=u1-impulse/m1, v2=u2+impulse/m2, afterEnergy=energy(v1,v2);
  const afterMomentum=m1*v1+m2*v2, energyLost=beforeEnergy-afterEnergy;
  const centerFrame={before:[u1-center,u2-center],after:[v1-center,v2-center]};
  if (![totalMass,p,center,beforeEnergy,impulse,v1,v2,afterEnergy,afterMomentum,energyLost,...centerFrame.before,...centerFrame.after].every(Number.isFinite))
    throw new RangeError('Values exceed finite numeric range');
  return {applied:approaching, restitution:e, centerVelocity:center, before:{v1:u1,v2:u2,momentum:p,energy:beforeEnergy}, after:{v1,v2,momentum:afterMomentum,energy:afterEnergy}, centerFrame, impulse, energyLost};
}
