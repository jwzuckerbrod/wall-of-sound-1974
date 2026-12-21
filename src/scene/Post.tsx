import { Bloom, EffectComposer, SMAA, SSAO, ToneMapping, Vignette } from '@react-three/postprocessing';
import { BlendFunction, ToneMappingMode } from 'postprocessing';
import { tierSettings, type Tier } from '../quality';

/**
 * Post-processing, driven entirely by the quality tier.
 *
 * Bloom is kept deliberately low. The only things in the scene bright enough to
 * bloom are the McIntosh meters and the highlights on the aluminum dust caps,
 * and that is the point — turn it up and the whole wall goes to mush.
 *
 * At the low tier the composer is skipped entirely rather than run with its
 * effects disabled, because the composer's own render targets are most of the
 * cost on a phone.
 *
 * Tone mapping lives HERE whenever this chain runs, as the ToneMapping effect
 * after bloom. The composer switches the renderer's own tone mapping off while
 * it is mounted, so without the effect the high and medium tiers showed no tone
 * mapping at all: whites clipped, `toneMappingExposure` did nothing, and the
 * low tier (no composer, renderer AgX) looked different from the other two
 * (qa-findings §30). The effect reads the renderer's `toneMappingExposure`, set
 * in Scene.tsx, so every tier shares one curve and one exposure. A quality
 * control should change quality, not brightness.
 */
export function Post({ tier }: { tier: Tier }) {
  const q = tierSettings(tier);

  if (!q.bloom && !q.ssao) return null;

  return (
    <EffectComposer enableNormalPass={q.ssao} multisampling={0}>
      {q.ssao ? (
        <SSAO
          blendFunction={BlendFunction.MULTIPLY}
          samples={16}
          rings={4}
          distanceThreshold={0.4}
          distanceFalloff={0.15}
          rangeThreshold={0.004}
          rangeFalloff={0.002}
          luminanceInfluence={0.6}
          radius={0.09}
          intensity={14}
          bias={0.035}
          worldDistanceThreshold={40}
          worldDistanceFalloff={8}
          worldProximityThreshold={2}
          worldProximityFalloff={1}
        />
      ) : (
        <></>
      )}
      {q.bloom ? (
        <Bloom
          intensity={q.bloomStrength}
          luminanceThreshold={0.72}
          luminanceSmoothing={0.28}
          mipmapBlur
          radius={0.62}
        />
      ) : (
        <></>
      )}
      <ToneMapping mode={ToneMappingMode.AGX} />
      <Vignette offset={0.32} darkness={0.55} eskil={false} />
      {tier === 'high' ? <SMAA /> : <></>}
    </EffectComposer>
  );
}
