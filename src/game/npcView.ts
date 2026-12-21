import * as T from "three/webgpu";
import type { Game } from "./model";
import { QUESTS, questDone } from "./quests";

export function createNpcs() {
  const group = new T.Group();
  const body = new T.CapsuleGeometry(0.34, 0.7, 4, 8);
  const head = new T.SphereGeometry(0.27, 10, 8);
  const skin = new T.MeshStandardMaterial({ color: "#f1d3b3", roughness: 0.8 });
  const mark = new T.ConeGeometry(0.2, 0.5, 4);
  const gold = new T.MeshBasicMaterial({ color: "#ffd166" });
  const marks: T.Mesh[] = [];
  const people = QUESTS.map((q) => {
    const person = new T.Group();
    const robe = new T.Mesh(body, new T.MeshStandardMaterial({ color: q.color, roughness: 0.8 }));
    robe.position.y = 1.1;
    const face = new T.Mesh(head, skin);
    face.position.y = 2;
    // Downward arrow: this character has a task for you right now.
    const arrow = new T.Mesh(mark, gold);
    arrow.position.y = 2.8;
    arrow.rotation.x = Math.PI;
    marks.push(arrow);
    person.add(robe, face, arrow);
    person.position.set(q.x, 0, q.z);
    group.add(person);
    return person;
  });
  return {
    group,
    update(g: Game, time: number) {
      people.forEach((p, i) => {
        p.visible = QUESTS[i].layer === g.layer;
        p.position.y = 0.04 * Math.sin(time * 2 + i);
        marks[i].visible = !questDone(g, i) && (i === 0 || questDone(g, i - 1));
        marks[i].rotation.y = time * 2;
      });
    },
  };
}
