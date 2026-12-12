import type { SimState } from '../../engine/types';

/**
 * The cabin tells the story: red emergency lights while power is down, CO₂ haze while
 * life support is down. Driven only by engine module states; each fades out when repaired.
 */
export function Atmosphere({ sim }: { sim: SimState }) {
  const powerDown = sim.modules.power.status !== 'nominal';
  const lifeDown = sim.modules.life.status !== 'nominal';
  return (
    <>
      <div className={`emergency absolute inset-0 ${powerDown ? '' : 'is-off'}`} aria-hidden="true">
        <div className="beacon beacon-l" />
        <div className="beacon beacon-r" />
      </div>
      <div className={`haze absolute inset-0 ${lifeDown ? '' : 'is-off'}`} aria-hidden="true" />
    </>
  );
}
