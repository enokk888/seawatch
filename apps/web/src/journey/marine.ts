import * as T from "three";

export function randomStream(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

const up = new T.Vector3(0, 1, 0);
const tau = 2 * Math.PI;
// Batch the thousands of branch segments, calyces and polyps by geometry.
export function batch(
  parent: T.Object3D,
  geometry: T.BufferGeometry,
  material: T.Material,
) {
  const transforms: T.Matrix4[] = [],
    colors: T.Color[] = [];
  const dummy = new T.Object3D();
  function build(indices?: number[]) {
    const mesh = new T.InstancedMesh(
      geometry,
      material,
      indices?.length ?? transforms.length,
    );
    for (let i = 0; i < mesh.count; i++) {
      const index = indices?.[i] ?? i;
      mesh.setMatrixAt(i, transforms[index]);
      mesh.setColorAt(i, colors[index]);
    }
    parent.add(mesh);
    return mesh;
  }
  return {
    add(
      p: T.Vector3,
      w: number,
      h: number,
      d: number,
      color: T.Color,
      axis = up,
    ) {
      dummy.position.copy(p);
      dummy.scale.set(w, h, d);
      dummy.quaternion.setFromUnitVectors(up, axis);
      dummy.updateMatrix();
      transforms.push(dummy.matrix.clone());
      colors.push(color);
    },
    finish() {
      return build();
    },
    // Split dense static habitat meshes so Three can cull whole patches
    // outside the camera frustum without dropping any visible instances.
    patches() {
      const groups = new Map<string, number[]>();
      transforms.forEach(({ elements: m }, i) => {
        const id = `${Math.floor(m[12] / 6)},${Math.floor(m[14] / 6)}`;
        const indices = groups.get(id);
        if (indices) indices.push(i);
        else groups.set(id, [i]);
      });
      for (const indices of groups.values()) build(indices);
    },
  };
}

export function colony(small = false) {
  const group = new T.Group(),
    rand = randomStream(137);
  const skeleton = new T.MeshStandardMaterial({ roughness: 0.82 });
  const branches = batch(
    group,
    new T.CylinderGeometry(0.74, 1, 1, 7, 1, true),
    skeleton,
  );
  const nodes = batch(group, new T.IcosahedronGeometry(1, 0), skeleton);
  const cups = batch(
    group,
    new T.CylinderGeometry(1, 0.48, 1, 8),
    new T.MeshStandardMaterial({ emissive: 0x41150a }),
  );
  const tips = batch(
    group,
    new T.IcosahedronGeometry(1, 0),
    new T.MeshStandardMaterial({ emissive: 0x632816 }),
  );
  const petals = batch(
    group,
    new T.ConeGeometry(1, 1, 4),
    new T.MeshStandardMaterial({ emissive: 0x914522 }),
  );
  const focus = new T.Vector3();
  const preferred = new T.Vector3(0.54, 1.92, 0.52);
  function fork(p: T.Vector3, dir: T.Vector3, r: number, n: number) {
    const a = dir.clone().normalize();
    const length = (0.21 + rand() * 0.16) * (1 + n * 0.08);
    const end = p.clone().addScaledVector(a, length);
    const c = new T.Color(0xffeacc).lerp(
      new T.Color(0x9c5348),
      Math.min(1, n * 0.119 + rand() * 0.24),
    );
    branches.add(p.clone().lerp(end, 0.5), r, length * 1.1, r, c, a);
    nodes.add(p, r * 1.09, r * 1.09, r * 1.09, c);
    for (let i = 0; i < 5; i++) {
      const side = new T.Vector3(
        (i % 2 ? 1 : -1) * (0.4 + rand()),
        0.8,
        rand() * 1.8 - 0.9,
      ).normalize();
      const b = p
        .clone()
        .lerp(end, (i + 1) / 5)
        .addScaledVector(side, r + 0.01);
      const size = 0.018 + rand() * 0.021;
      cups.add(
        b,
        size,
        size * 2,
        size,
        new T.Color(i % 2 ? 0xff6632 : 0xffad6a),
        side,
      );
      if (!small && n < 3 && i % 2 === 0) {
        const across = new T.Vector3().crossVectors(side, up).normalize();
        for (let angle = 0; angle < 6; angle++) {
          const ray = across
            .clone()
            .applyAxisAngle(side, (angle * tau) / 6)
            .addScaledVector(side, 1.27)
            .normalize();
          petals.add(
            b.clone().addScaledVector(side, size).addScaledVector(ray, size),
            size * 0.27,
            size * 2.56,
            size * 0.27,
            new T.Color(0xffe6bb),
            ray,
          );
        }
      }
      if (b.distanceToSquared(preferred) < focus.distanceToSquared(preferred))
        focus.copy(b);
      tips.add(
        b.addScaledVector(side, size * 1.1),
        size * 0.86,
        size * 0.64,
        size * 0.86,
        new T.Color(0xffead0),
        side,
      );
    }
    if (!n) return;
    for (const sign of [-1, 1]) {
      if (sign === -1 && n < 5 && rand() < 0.21) continue;
      fork(
        end,
        new T.Vector3(
          a.x * 0.72 + sign * (0.23 + rand() * 0.74),
          0.38 + rand() * 0.7,
          a.z * 0.58 + rand() - 0.5,
        ),
        r * 0.78,
        n - 1,
      );
    }
  }
  for (let i = -2; i <= 2; i++)
    fork(
      new T.Vector3(i * 0.11, 0, rand() * 0.16),
      new T.Vector3(i * 0.78, 1, rand() - 0.5),
      0.091,
      small ? 4 : i === 0 ? 6 : 5,
    );
  branches.finish();
  nodes.finish();
  cups.finish();
  tips.finish();
  if (!small) petals.finish();
  return { group, focus };
}

type Point = [number, number, number];
// Rings along a longitudinal axis. Shared vertices keep the silhouette smooth.
export function skin(
  group: T.Group,
  steps: number,
  sides: number,
  point: (u: number, a: number) => Point,
  shade: (u: number, a: number) => number,
  shine = 0.48,
) {
  const xyz: number[] = [],
    colors: number[] = [],
    indices: number[] = [];
  for (let i = 0; i <= steps; i++)
    for (let j = 0; j < sides; j++) {
      const u = i / steps,
        a = (tau * j) / sides;
      xyz.push(...point(u, a));
      colors.push(...new T.Color(shade(u, a)).toArray());
      const k = i * sides + j,
        l = i * sides + ((j + 1) % sides);
      if (i) indices.push(k - sides, l - sides, k, k, l - sides, l);
    }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(xyz, 3));
  geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  group.add(
    new T.Mesh(
      geo,
      new T.MeshStandardMaterial({
        vertexColors: true,
        side: T.DoubleSide,
        roughness: shine,
      }),
    ),
  );
  return geo;
}

export function swimmer(squid: boolean) {
  const group = new T.Group(),
    rand = randomStream(91);
  const ball = new T.SphereGeometry(1, 28, 18);
  function oval(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    color: number,
  ) {
    const obj = new T.Mesh(
      ball,
      new T.MeshStandardMaterial({ color, roughness: 0.26 }),
    );
    obj.position.set(x, y, z);
    obj.scale.set(w, h, d);
    group.add(obj);
    return obj;
  }
  const flexible: T.BufferGeometry[] = [];
  if (squid) {
    oval(-0.81, 0, 0, 0.39, 0.33, 0.365, 0xff9372);
    flexible.push(
      skin(
        group,
        100,
        60,
        (u, a) => {
          const r =
            0.42 * (1 - u) ** 0.62 * (0.87 + 0.52 * Math.sin(Math.PI * u));
          return [-0.64 + u * 2.7, r * Math.cos(a), r * Math.sin(a)];
        },
        (u, a) =>
          rand() < 0.085
            ? 0x9d3343
            : Math.cos(a) < -0.48
              ? 0xffdac0
              : rand() < u * 0.7
                ? 0xf56c52
                : 0xffa07e,
      ),
    );
    for (let i = 0; i < 10; i++) {
      const angle = (tau * i) / 10,
        long = i === 3 || i === 8;
      flexible.push(
        skin(
          group,
          40,
          9,
          (u, a) => {
            const s = 0.2 + 0.31 * u + 0.11 * Math.sin(6 * u + i),
              r =
                0.068 * (1 - u) +
                0.005 +
                (long && u > 0.83 ? 0.045 * Math.sin((u - 0.83) * 18) : 0);
            return [
              -1 - u * (long ? 1.98 : 1 + randLength(i)),
              Math.cos(angle) * s + r * Math.cos(a) - u * u * 0.31,
              Math.sin(angle) * s + r * Math.sin(a),
            ];
          },
          (_u, a) => (Math.cos(a) > 0.1 ? 0xff865d : 0xffdfbf),
        ),
      );
    }
  } else {
    flexible.push(
      skin(
        group,
        120,
        64,
        (u, a) => {
          const r = 0.49 * Math.sin(Math.PI * u ** 0.68) ** 0.66 + 0.09 * u;
          return [
            -2.32 + u * 4,
            r * Math.cos(a) - 0.06 * (1 - u),
            0.69 * r * Math.sin(a),
          ];
        },
        (_, a) => {
          const h = Math.cos(a);
          return h > 0.46
            ? rand() < 0.46
              ? 0x366273
              : 0x406879
            : h > 0.07
              ? 0x87a9ac
              : h > -0.02
                ? 0x4a747e
                : rand() < 0.22
                  ? 0xbcc9c1
                  : 0xe4ddc9;
        },
      ),
    );
    for (const [x, length, y, h] of [
      [-1.09, 0.66, 0.42, 0.37],
      [-0.44, 1.94, 0.47, 0.24],
      [-0.39, 1.88, -0.47, -0.21],
    ]) {
      flexible.push(
        skin(
          group,
          45,
          6,
          (u, a) => [
            x + length * u,
            h * Math.sin(Math.PI * u) ** 0.6 * (1 + Math.cos(a)) * 0.5 +
              y * (1 - u * (length < 1 ? 0.02 : 0.61)) -
              0.04,
            0.024 * Math.sin(a),
          ],
          (u) => (Math.round(u * 45) % 2 ? 0x607f7d : 0x38616e),
        ),
      );
    }
    flexible.push(
      skin(
        group,
        25,
        32,
        (u, a) => [
          1.6 + u * 0.72 + 0.16 * u * Math.abs(Math.cos(a)),
          (0.09 + u * 0.43) * Math.cos(a),
          0.045 * Math.sin(a),
        ],
        (_, a) => (Math.sin(23 * a) > 0 ? 0x547579 : 0x315164),
      ),
    );
  }
  for (const sign of [-1, 1]) {
    if (squid) {
      flexible.push(
        skin(
          group,
          48,
          14,
          (u, a) => [
            0.47 + u * 1.59,
            0.055 * Math.cos(a),
            sign * Math.sin(Math.PI * u) ** 0.84 * (0.49 + 0.42 * Math.sin(a)),
          ],
          (u) => (Math.round(u * 48) % 4 ? 0xff967e : 0xffc190),
        ),
      );
    } else {
      oval(-0.78, -0.18, 0.34 * sign, 0.56, 0.105, 0.04, 0x537671).rotation.z =
        -0.24;
      oval(
        -1.91,
        -0.205,
        0.161 * sign,
        0.34,
        0.023,
        0.04,
        0x243b3d,
      ).rotation.z = 0.12;
    }
    const x = squid ? -0.87 : -1.72,
      y = squid ? 0 : 0.044,
      z = squid ? 0.325 : 0.266,
      r = squid ? 0.2 : 0.109;
    oval(
      x,
      y,
      sign * z,
      r * 1.18,
      r * 1.18,
      r * 0.55,
      squid ? 0xafd9bf : 0xe0b66f,
    );
    oval(
      x - 0.01,
      y,
      sign * (z + r * 0.32),
      r * 0.92,
      r * 0.92,
      r * 0.47,
      0x081122,
    );
    oval(
      x - r * 0.29,
      y + r * 0.38,
      sign * (z + r * 0.75),
      r * 0.23,
      r * 0.23,
      r * 0.08,
      0xffffff,
    );
  }
  const deform = flexible.map((g) => ({
    attr: g.getAttribute("position"),
    base: g.getAttribute("position").array.slice(),
  }));
  return {
    group,
    // A vertex on the moving dorsal edge of the mantle or lateral stripe.
    locate(out: T.Vector3) {
      const attr = flexible[0].getAttribute("position");
      return group.localToWorld(
        out.fromBufferAttribute(attr, squid ? 65 * 60 : 60 * 64 + 16),
      );
    },
    animate(t: number, beat: number, alarm: number) {
      group.position.x = 0.14 * Math.sin(t * 0.48);
      group.rotation.y = 0.23 + 0.24 * Math.cos(t * 0.56);
      group.rotation.z = squid
        ? 0.33 + Math.sin(t) * 0.05
        : Math.sin(t * 0.86) * 0.04;
      group.rotation.x = squid ? 0.45 : 0.06;
      // Contract the mantle during the jet and stream the arms behind it.
      const pulse = squid ? 1 - 0.035 * Math.sin(t * 2.8) - 0.15 * alarm : 1;
      for (const { attr, base } of deform) {
        for (let i = 0; i < attr.count; i++) {
          const x = base[3 * i],
            bend = squid ? Math.max(0, -x - 1) : Math.max(0, x + 0.84);
          const muscle = squid && attr === deform[0].attr ? pulse : 1;
          attr.setZ(
            i,
            base[3 * i + 2] * muscle +
              bend *
                bend *
                (squid ? 0.062 : 0.047) *
                Math.sin(t * 2.37 + beat - x * 2),
          );
          if (squid)
            attr.setY(
              i,
              base[3 * i + 1] * muscle +
                bend *
                  0.086 *
                  Math.sin(t * 2 + beat + x * 4 + base[3 * i + 2] * 5),
            );
        }
        attr.needsUpdate = true;
      }
    },
  };
}
function randLength(i: number) {
  return 0.28 * Math.sin(i * 37);
}
