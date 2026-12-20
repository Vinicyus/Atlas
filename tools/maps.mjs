import * as geo from 'd3-geo';
import { feature } from 'topojson-client';
import fs from 'node:fs';

import { countries, pool } from '../src/app/countries.ts';
const world = JSON.parse(
  fs.readFileSync(new URL(import.meta.resolve('world-atlas/countries-50m.json'))),
);
const all = feature(world, world.objects.countries).features;
const geoData = new Map();
for (const { id } of countries) {
  const f = all.find((f) => (id ? +f.id === id : f.properties.name === 'Kosovo'));
  const polys = (g) =>
    g.geometry.type === 'Polygon' ? [g.geometry.coordinates] : g.geometry.coordinates;
  const coordinates = polys(f).filter((p) => {
    const [x, y] = p[0][0];
    if ([250, 528, 724, 620, 826].includes(id)) return y > 35 && x > -15;
    if (id === 578) return y < 72;
    if (id === 643 && y > 76) return false;
    if (id === 840) return x < -60 && x > -169 && y > 23;
    if (id === 554) return y > -48 && x > 0;
    return true;
  });
  if (id === 706 || id === 196)
    coordinates.push(
      ...polys(all.find((f) => f.properties.name === (id === 706 ? 'Somaliland' : 'N. Cyprus'))),
    );
  geoData.set(id, { type: 'MultiPolygon', coordinates });
}
const brazil = JSON.parse(fs.readFileSync(new URL('./brazil-uf.json', import.meta.url)));
const us = JSON.parse(fs.readFileSync(new URL(import.meta.resolve('us-atlas/states-10m.json'))));
function polygons(geometry) {
  return geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates;
}
for (const { properties, geometry } of brazil.features) {
  // IBGE GeoJSON rings wind in the opposite direction from D3's spherical polygons.
  const coordinates = polygons(geometry).map((polygon) => polygon.map((ring) => ring.reverse()));
  geoData.set(1000 + Number(properties.codarea), { type: 'MultiPolygon', coordinates });
}
for (const { id, geometry } of feature(us, us.objects.states).features) {
  geoData.set(2000 + Number(id), { type: 'MultiPolygon', coordinates: polygons(geometry) });
}
const maps = [
  geo.geoNaturalEarth1(),
  geo.geoAzimuthalEqualArea().rotate([-15, -53]),
  geo.geoEquirectangular().rotate([-110]),
  geo.geoMercator(),
  geo.geoAzimuthalEqualArea().rotate([98, -38]),
  geo.geoMercator(),
  geo.geoAzimuthalEqualArea().rotate([54, 14]),
  geo.geoAlbersUsa(),
];
for (const [index, projection] of maps.entries()) {
  const targets = pool(index);
  const shapes = targets.map((c) => geoData.get(c.id));
  if (index === 1) {
    // Keep the European part of Russia in the regional frame.
    const r = shapes.findIndex((g) => g === geoData.get(643));

    const crop = (ring) => {
      ring = ring.map(([x, y]) => [x < 0 ? x + 360 : x, y]);
      const result = [];
      for (let i = 1; i < ring.length; i++) {
        const [a, b] = ring[i - 1],
          [x, y] = ring[i];
        if (a < 60 !== x < 60) result.push([60, b + ((y - b) * (60 - a)) / (x - a)]);
        if (x < 60) result.push([x, y]);
      }
      if (result.length) result.push(result[0]);
      return result;
    };
    shapes[r] = {
      type: 'MultiPolygon',
      coordinates: shapes[r].coordinates
        .filter((p) => p[0].some(([x, y]) => x > 0 && x < 60 && y < 72))
        .map((p) => p.map(crop).filter((r) => r.length)),
    };
  }
  const collection = { type: 'GeometryCollection', geometries: shapes };
  projection.fitSize([1200, 900], collection);
  const path = geo.geoPath(projection).digits(1);
  const [[x, y], [u, v]] = path.bounds(collection);
  const box = [x - 12, y - 12, u - x + 24, v - y + 24].map(Math.round);
  const paths = targets
    .map((c, i) => {
      const g = shapes[i],
        area = path.area(g);

      const main = g.coordinates
        .map((coordinates) => ({ type: 'Polygon', coordinates }))
        .sort((a, b) => path.area(b) - path.area(a))[0];
      const [[x0, y0], [x1, y1]] = path.bounds(main);
      const [mx, my] = path.centroid(main);
      // Find an interior point, favoring separation from coastlines and borders.
      const pts = main.coordinates[0].map((p) => projection(p)).filter(Boolean);
      let cx = mx,
        cy = my,
        best = -Infinity;
      for (let i = 0; i < 16; i++)
        for (let j = 0; j < 16; j++) {
          const x = x0 + ((x1 - x0) * (i + 0.5)) / 16,
            y = y0 + ((y1 - y0) * (j + 0.5)) / 16;
          if (!geo.geoContains(main, projection.invert([x, y]))) continue;
          let dist = Infinity;
          for (let k = 1; k < pts.length; k++) {
            const [a, b] = pts[k - 1],
              dx = pts[k][0] - a,
              dy = pts[k][1] - b;
            const t = Math.max(
              0,
              Math.min(1, ((x - a) * dx + (y - b) * dy) / (dx * dx + dy * dy || 1)),
            );
            dist = Math.min(dist, (x - a - t * dx) ** 2 + (y - b - t * dy) ** 2);
          }
          const score = Math.sqrt(dist) - 0.14 * Math.hypot(mx - x, my - y);
          if (score > best) {
            cx = x;
            cy = y;
            best = score;
          }
        }
      cx = +cx.toFixed(2);
      cy = +cy.toFixed(2);
      return { id: c.id, d: path(g), x: cx, y: cy, area: Math.round(area) };
    })
    .sort((a, b) => b.area - a.area);
  if (paths.some((p) => !p.d || !Number.isFinite(p.x) || !Number.isFinite(p.y)))
    throw Error('Invalid map ' + index);
  fs.writeFileSync('public/map-' + index + '.json', JSON.stringify({ box, paths }));
  const small = paths
    .map((p) =>
      p.d.replace(/\d+\.\d/g, (m) => Math.round(+m)).replace(/L(\d+,\d+)(?:L\1(?=L|Z))+/g, 'L$1'),
    )
    .join('');
  fs.writeFileSync(
    'public/region-' + index + '.svg',
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="' +
      box.join(' ') +
      '"><path fill="' +
      ['#349879', '#518bdb', '#e18b56', '#d3a038', '#9371d0', '#d96979', '#59a55c', '#388faa'][
        index
      ] +
      '" stroke="white" stroke-width="3" stroke-opacity=".76" stroke-linejoin="round" d="' +
      small +
      '"/></svg>',
  );
}
