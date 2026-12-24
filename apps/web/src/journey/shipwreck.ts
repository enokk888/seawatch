import * as T from "three";
import { batch, randomStream } from "./marine";
import { floorAt, type wrecks } from "../../../../packages/science/trench";

const V = T.Vector3,
  C = T.Color;
export function shipwreck(
  parent: T.Group,
  w: (typeof wrecks)[number],
  broken: boolean,
) {
  const ship = new T.Group();
  parent.add(ship);
  ship.position.set(w.x, floorAt(w.d) - 0.17, -w.d);
  ship.rotation.z = broken ? -0.13 : 0.065;
  ship.rotation.x = broken ? 0.24 : -0.11;
  ship.scale.setScalar(w.size);
  const rand = randomStream(w.d);
  const beam = batch(
    ship,
    new T.BoxGeometry(),
    new T.MeshStandardMaterial({ roughness: 0.93 }),
  );
  const pipe = batch(
    ship,
    new T.CylinderGeometry(1, 1, 1, 10),
    new T.MeshStandardMaterial(),
  );
  const reef = batch(
    ship,
    new T.IcosahedronGeometry(1, 0),
    new T.MeshStandardMaterial({ flatShading: true }),
  );
  const lights = batch(ship, new T.BoxGeometry(), new T.MeshBasicMaterial());
  const paint = new C(broken ? "#396979" : "#bf6033"),
    rust = new C("#693827"),
    iron = new C("#2a393c"),
    cream = new C("#d8c29a");
  const weather = (c: T.Color) =>
    c
      .clone()
      .lerp(rust, rand() ** 3 * 0.9)
      .multiplyScalar(0.58 + 0.62 * rand());
  function bar(a: T.Vector3, b: T.Vector3, r: number, c = iron) {
    const dir = b.clone().sub(a);
    pipe.add(
      a.clone().lerp(b, 0.5),
      r,
      dir.length(),
      r,
      weather(c),
      dir.normalize(),
    );
  }
  // Planks flare out from a narrow keel, with ribs left exposed at the break.
  function edge(f: number, h: number, side: number) {
    return new V(
      -3.9 + f * (7.6 + h * 0.54),
      0.05 + 1.92 * h + 0.46 * f ** 5,
      side * (0.4 + h * 0.9) * (0.78 + 0.36 * Math.sin(f * 3.8)) * (1 - f ** 6),
    );
  }
  for (const side of [-1, 1]) {
    for (let i = 0; i < 32; i++) {
      const a = i / 32,
        b = (i + 1) / 32;
      const gap = broken && i > 13 && i < 21;
      for (let j = 0; j < 10; j++) {
        const h = j / 10;
        const p = edge(a, h, side),
          q = edge(b, h, side);
        if (gap || rand() < (broken ? 0.16 : 0.024)) continue;
        beam.add(
          p.clone().lerp(q, 0.5),
          0.23,
          p.distanceTo(q) * 1.13,
          0.15,
          weather(j === 9 ? cream : j < 3 ? rust : paint),
          q.clone().sub(p).normalize(),
        );
        // Board orientation follows the hull tangent.
      }
      const rail = edge(a, 1, side),
        next = edge(b, 1, side);
      if (!gap) {
        const cap = new V(0, 0.35, 0);
        if (!(i % 2)) bar(rail, rail.clone().add(cap), 0.023);
        bar(rail.clone().add(cap), next.clone().add(cap), 0.023);
        beam.add(
          new V(rail.x, rail.y - 0.05, 0),
          0.32,
          0.11,
          Math.max(0.1, Math.abs(rail.z) * 2),
          weather(rust),
        );
      }
      if (!(i % 2)) bar(edge(a, 0, side), rail, 0.054);
      if (i % 3 === 0 && !gap)
        bar(
          edge(a, 0.79, side),
          edge(a, 0.79, side).add(new V(0, 0, 0.13 * side)),
          0.095,
          iron,
        );
    }
  }
  for (const sign of [-1, 1]) {
    beam.add(new V(-1.85, 2.4, 0.86 * sign), 2.6, 0.91, 0.12, weather(cream));
    beam.add(new V(-1.85, 3.23, 0.86 * sign), 2.6, 0.14, 0.12, weather(cream));
    for (let k = 0; k < 6; k++) {
      const x = -3.1 + k * 0.5;
      beam.add(new V(x, 3, 0.86 * sign), 0.08, 0.56, 0.11, weather(iron));
      if (k < 5)
        lights.add(
          new V(x + 0.25, 3, 0.81 * sign),
          0.41,
          0.34,
          0.03,
          new C(k === 2 || (k === 1 && !broken) ? "#ffc474" : "#102531"),
        );
    }
    beam.add(
      new V(-1.85 + 1.25 * sign, 2.57, 0),
      0.11,
      1.3,
      1.7,
      weather(cream),
    );
  }
  beam.add(new V(-1.85, 3.38, 0), 3, 0.14, 2, weather(iron));
  bar(new V(-2.44, 3.4, 0), new V(-2.6, 4.48, 0), 0.33, paint);
  bar(new V(-2.6, 4.4, 0), new V(-2.62, 4.56, 0), 0.36);
  const mast = new V(broken ? 3.5 : 1.55, broken ? 4.1 : 6.55, 0);
  bar(new V(1, 1.8, 0), mast, 0.084);
  bar(
    mast.clone().add(new V(-0.88, -0.7, 0)),
    mast.clone().add(new V(0.88, -0.7, 0)),
    0.047,
  );
  for (const end of [new V(4, 2.32, 0), new V(-2, 3.4, 0)]) {
    let p = mast;
    for (let i = 1; i <= 16; i++) {
      const q = mast.clone().lerp(end, i / 16);
      q.y -= 0.53 * Math.sin((Math.PI * i) / 16);
      bar(p, q, 0.017);
      p = q;
    }
  }
  for (let i = 0; i < 250; i++) {
    const p = edge(rand(), rand(), rand() < 0.5 ? 1 : -1);
    const r = 0.035 + 0.11 * rand();
    reef.add(p, r * 1.6, r, r, new C(i % 3 ? "#826541" : "#cc693f"));
    if (i % 5 === 0) {
      const q = p.clone().add(new V(rand() * 0.18, 0.28 * rand(), 0.05));
      bar(p, q, 0.022, cream);
      reef.add(q, 0.07, 0.08, 0.07, new C("#e98469"));
    }
  }
  beam.finish();
  pipe.finish();
  lights.finish();
  reef.finish();
}
