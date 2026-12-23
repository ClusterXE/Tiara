import * as T from "three/webgpu";
import {
  builtinAOContext,
  mrt,
  normalView,
  pass,
  renderOutput,
  screenUV,
} from "three/tsl";
import { bloom } from "three/addons/tsl/display/BloomNode.js";
import { fxaa } from "three/addons/tsl/display/FXAANode.js";
import { ao } from "three/addons/tsl/display/GTAONode.js";

type DisposableNode = { dispose?: () => void };

/**
 * Quality-gated render pipeline:
 *  - 0/1: direct forward render, no post-processing overhead;
 *  - 2: bloom + FXAA (plus renderer MSAA);
 *  - 3: depth/normal pre-pass + ground-truth ambient occlusion;
 *  - 4: higher-quality GTAO (global illumination comes from ddgi.ts).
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
      camera.layers.enable(1);
      prePass.setLayers(new T.Layers());
      prePass.setMRT(mrt({ output: normalView }));
      parts.push(prePass);
      const depthNode = prePass.getTextureNode("depth");
      const normalNode = prePass.getTextureNode("output");

      const aoEffect = ao(depthNode, normalNode, camera);
      // Ultra traces AO at higher resolution; DDGI supplies the bounce light.
      aoEffect.resolutionScale = q >= 4 ? 0.75 : 0.5;
      aoEffect.radius.value = 0.85;
      aoEffect.thickness.value = 1.6;
      aoEffect.scale.value = 1.15;
      aoEffect.samples.value = q >= 4 ? 16 : 10;
      parts.push(aoEffect);
      scenePass.contextNode = builtinAOContext(aoEffect.getTextureNode().sample(screenUV).r);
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
