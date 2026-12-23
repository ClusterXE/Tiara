import * as T from "three/webgpu";
import {
  builtinAOContext,
  context,
  mrt,
  normalView,
  pass,
  renderOutput,
  screenUV,
  vec4,
} from "three/tsl";
import { bloom } from "three/addons/tsl/display/BloomNode.js";
import { fxaa } from "three/addons/tsl/display/FXAANode.js";
import { ao } from "three/addons/tsl/display/GTAONode.js";
import { ssgi } from "three/addons/tsl/display/SSGINode.js";

type DisposableNode = { dispose?: () => void };

/**
 * Quality-gated render pipeline:
 *  - 0/1: direct forward render, no post-processing overhead;
 *  - 2: bloom + FXAA (plus renderer MSAA);
 *  - 3: depth/normal pre-pass + ground-truth ambient occlusion;
 *  - 4: GTAO + screen-space global illumination (indirect diffuse bounce).
 * Every stage degrades gracefully when a backend or shader is unavailable.
 */
export function createPostFX(
  renderer: T.WebGPURenderer,
  scene: T.Scene,
  camera: T.PerspectiveCamera,
  quality: number,
) {
  if (quality < 2) return null;
  let level = quality;
  let pipeline: T.RenderPipeline | null = null;
  let parts: DisposableNode[] = [];
  let failed = false;

  const teardown = () => {
    if (pipeline) {
      try {
        pipeline.dispose();
      } catch {
        /* already released */
      }
      pipeline = null;
    }
    for (const node of parts) {
      try {
        node.dispose?.();
      } catch {
        /* already released */
      }
    }
    parts = [];
  };

  const build = (q: number) => {
    teardown();
    const pipe = new T.RenderPipeline(renderer);
    pipe.outputColorTransform = false;
    const scenePass = pass(scene, camera);
    parts.push(scenePass);
    // Fetch the beauty texture before compiling the rest of the graph so the
    // pass knows which outputs are consumed by effects and the final composite.
    const beauty = scenePass.getTextureNode("output");

    if (q >= 3) {
      const prePass = pass(scene, camera);
      prePass.transparent = false;
      prePass.setMRT(mrt({ output: normalView }));
      parts.push(prePass);
      const depthNode = prePass.getTextureNode("depth");
      const normalNode = prePass.getTextureNode("output");

      if (q >= 4) {
        // SSGI already computes AO during its hemisphere march. Reusing that
        // attachment avoids running a second raymarch (GTAO) over the frame.
        const giEffect = ssgi(beauty, depthNode, normalNode, camera);
        giEffect.resolutionScale = 0.5;
        giEffect.sliceCount.value = 2;
        giEffect.stepCount.value = 8;
        giEffect.aoIntensity.value = 1;
        giEffect.giIntensity.value = 3.4;
        giEffect.radius.value = 6;
        giEffect.thickness.value = 1.4;
        giEffect.useTemporalFiltering = true;
        parts.push(giEffect);
        const aoNode = giEffect.getAONode().sample(screenUV).r;
        const giSample = giEffect.getGINode().sample(screenUV);
        scenePass.contextNode = builtinAOContext(
          aoNode,
          context({ indirectDiffuse: vec4(giSample.rgb, 1) }),
        );
      } else {
        const aoEffect = ao(depthNode, normalNode, camera);
        aoEffect.resolutionScale = 0.5;
        aoEffect.radius.value = 0.85;
        aoEffect.thickness.value = 1.6;
        aoEffect.scale.value = 1.15;
        aoEffect.samples.value = 10;
        parts.push(aoEffect);
        scenePass.contextNode = builtinAOContext(aoEffect.getTextureNode().sample(screenUV).r);
      }
    }
    const glow = bloom(beauty, q >= 4 ? 0.22 : 0.18, 0.42, q >= 4 ? 0.82 : 0.88);
    parts.push(glow);
    const composed = beauty.add(glow);
    const graded = renderOutput(composed, renderer.toneMapping, renderer.outputColorSpace);
    parts.push(graded);
    const antialiased = fxaa(graded);
    parts.push(antialiased);
    pipe.outputNode = antialiased;
    pipe.needsUpdate = true;
    pipeline = pipe;
  };

  try {
    build(level);
  } catch (err) {
    console.warn("[postfx] disabled:", err);
    teardown();
    return null;
  }

  return {
    render() {
      if (failed || !pipeline) {
        renderer.render(scene, camera);
        return;
      }
      try {
        pipeline.render();
      } catch (err) {
        console.warn("[postfx] falling back:", err);
        level--;
        if (level >= 2) {
          try {
            build(level);
            pipeline?.render();
            return;
          } catch (again) {
            console.warn("[postfx] reduced pipeline unavailable:", again);
            teardown();
          }
        }
        failed = true;
        renderer.render(scene, camera);
      }
    },
    dispose() {
      teardown();
    },
  };
}

export type PostFX = NonNullable<ReturnType<typeof createPostFX>>;
