import { useEffect, useRef } from 'react';
import L from 'leaflet';
import type { FeatureCollection } from 'geojson';
import region from '../assets/region.json';
import { usePrefs } from '../prefs';
import { fmtNumber } from '../labels';

// Offline base map: coastline, lakes and the Jordan River from Natural Earth
// (public domain), so the map needs no external tile service. Colours come from
// CSS classes, so the map follows the light/dark theme without redrawing.
export interface MapPoint {
  id: number;
  name: string;
  subtitle: string;
  latitude: number;
  longitude: number;
  verified: boolean;
  /** Value that sizes the bubble (e.g. population in the selected year); null = no data. */
  value?: number | null;
}

const BOUNDS: L.LatLngBoundsExpression = [
  [29.4, 33.7],
  [33.5, 36.5],
];

// Reference labels for orientation (approximate city centres).
const CITIES: [string, string, number, number][] = [
  ['جنين', 'Jenin', 32.461, 35.3],
  ['طولكرم', 'Tulkarm', 32.31, 35.03],
  ['نابلس', 'Nablus', 32.222, 35.262],
  ['قلقيلية', 'Qalqilya', 32.19, 34.97],
  ['طوباس', 'Tubas', 32.322, 35.369],
  ['سلفيت', 'Salfit', 32.085, 35.18],
  ['رام الله', 'Ramallah', 31.903, 35.204],
  ['أريحا', 'Jericho', 31.857, 35.444],
  ['القدس', 'Jerusalem', 31.778, 35.235],
  ['بيت لحم', 'Bethlehem', 31.705, 35.2],
  ['الخليل', 'Hebron', 31.532, 35.099],
  ['غزة', 'Gaza', 31.502, 34.467],
];
const WATER_LABELS: [string, string, number, number][] = [
  ['البحر المتوسط', 'Mediterranean Sea', 32.2, 34.3],
  ['البحر الميت', 'Dead Sea', 31.5, 35.49],
  ['نهر الأردن', 'Jordan River', 32.25, 35.58],
];

// Area, not radius, follows the value, so a village twice as big looks twice as big.
const radiusFor = (value: number | null | undefined, max: number) =>
  value === undefined
    ? 8
    : value === null
      ? 4
      : 5 + 19 * Math.sqrt(Math.max(0, value) / Math.max(1, max));

export default function VillageMap({
  points,
  maxValue = 1,
  selectedId,
  focusId,
  height,
  onSelect,
  flyTo,
  className = '',
}: {
  points: MapPoint[];
  maxValue?: number;
  selectedId?: number | null;
  /** Centre the map on this village (used by the small map on a village page). */
  focusId?: number;
  height?: number | string;
  onSelect?: (id: number) => void;
  flyTo?: { id: number; nonce: number } | null;
  className?: string;
}) {
  const { lang, t } = usePrefs();
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const labels = useRef<L.LayerGroup | null>(null);
  const markers = useRef(new Map<number, L.CircleMarker>());
  const radii = useRef(new Map<number, number>());
  const pulse = useRef<L.Marker | null>(null);
  const fitted = useRef(false);
  const onSelectRef = useRef(onSelect);
  onSelectRef.current = onSelect;

  // Map and base layers: created once.
  useEffect(() => {
    if (!box.current) return;
    const m = L.map(box.current, {
      zoomSnap: 0.25,
      minZoom: 7,
      maxZoom: 12,
      maxBounds: BOUNDS,
      maxBoundsViscosity: 0.8,
      zoomControl: false,
    });
    L.control.zoom({ position: 'bottomleft' }).addTo(m);
    m.attributionControl.setPrefix(false);
    m.attributionControl.addAttribution('Natural Earth');
    L.geoJSON(region as FeatureCollection, {
      interactive: false,
      style: (f) => {
        const kind = f?.properties?.kind;
        if (kind === 'land')
          return { className: 'lf-land', weight: 1, fillOpacity: 1 };
        if (kind === 'lake')
          return { className: 'lf-water', weight: 1, fillOpacity: 1 };
        return { className: 'lf-river', weight: 2, fill: false };
      },
    }).addTo(m);
    labels.current = L.layerGroup().addTo(m);
    // A view must exist before layers are added; points refine it below.
    m.fitBounds([
      [31.3, 34.85],
      [32.5, 35.6],
    ]);
    map.current = m;
    const resize = new ResizeObserver(() => m.invalidateSize());
    resize.observe(box.current);
    return () => {
      resize.disconnect();
      // Stop running fly/zoom animations first, or they fire after removal.
      m.stop();
      m.off();
      m.remove();
      map.current = null;
      markers.current.clear();
      radii.current.clear();
    };
  }, []);

  // Place-name labels follow the interface language.
  useEffect(() => {
    const group = labels.current;
    if (!group) return;
    group.clearLayers();
    const add = (cls: string, text: string, lat: number, lng: number) => {
      const span = document.createElement('span');
      span.textContent = text;
      group.addLayer(
        L.marker([lat, lng], {
          interactive: false,
          keyboard: false,
          icon: L.divIcon({ className: cls, html: span, iconSize: [0, 0] }),
        }),
      );
    };
    for (const [ar, en, lat, lng] of CITIES)
      add('map-city', lang === 'ar' ? ar : en, lat, lng);
    for (const [ar, en, lat, lng] of WATER_LABELS)
      add('map-water', lang === 'ar' ? ar : en, lat, lng);
  }, [lang]);

  // Village bubbles: added, removed and resized (with a short animation) as data changes.
  useEffect(() => {
    const m = map.current;
    if (!m) return;
    const seen = new Set<number>();
    const targets = new Map<number, number>();
    for (const p of points) {
      seen.add(p.id);
      const target = radiusFor(p.value, maxValue);
      targets.set(p.id, target);
      let mk = markers.current.get(p.id);
      if (!mk) {
        mk = L.circleMarker([p.latitude, p.longitude], {
          radius: 0,
          weight: 2,
        }).addTo(m);
        mk.on('click', () => onSelectRef.current?.(p.id));
        markers.current.set(p.id, mk);
        radii.current.set(p.id, 0);
      }
      const noData = p.value === null;
      // Leaflet applies className only on creation, so classes are kept in sync here.
      const el = (mk as unknown as { _path?: SVGPathElement })._path;
      if (el)
        el.setAttribute(
          'class',
          `leaflet-interactive lf-village ${p.verified ? 'is-verified' : 'is-draft'}${
            noData ? ' no-data' : ''
          }${p.id === selectedId ? ' is-selected' : ''}`,
        );
      // Names come from the API: set as text, never as HTML.
      const tip = document.createElement('div');
      tip.className = 'map-tip';
      tip.dir = 'auto';
      const title = document.createElement('b');
      title.textContent = p.name;
      const sub = document.createElement('small');
      sub.textContent =
        p.value != null
          ? `${p.subtitle} · ${fmtNumber(p.value)} ${t('نسمة', 'people')}`
          : p.value === null
            ? `${p.subtitle} · ${t('لا سجل لهذه السنة', 'no record for this year')}`
            : p.subtitle;
      tip.append(title, document.createElement('br'), sub);
      mk.unbindTooltip();
      mk.bindTooltip(tip, {
        direction: 'top',
        offset: [0, -6],
        permanent: p.id === focusId,
        className: 'map-tooltip',
      });
    }
    for (const [id, mk] of markers.current)
      if (!seen.has(id)) {
        mk.remove();
        markers.current.delete(id);
        radii.current.delete(id);
      }

    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const from = new Map(radii.current);
    const start = performance.now();
    const ms = reduce ? 0 : 650;
    let frame = 0;
    const step = (now: number) => {
      const k = ms ? Math.min(1, (now - start) / ms) : 1;
      const ease = 1 - Math.pow(1 - k, 3);
      for (const [id, target] of targets) {
        const r = (from.get(id) ?? 0) + (target - (from.get(id) ?? 0)) * ease;
        markers.current.get(id)?.setRadius(r);
        radii.current.set(id, r);
      }
      if (k < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    // Smaller bubbles on top so every village stays clickable.
    [...targets.entries()]
      .sort((a, b) => b[1] - a[1])
      .forEach(([id]) => markers.current.get(id)?.bringToFront());

    const focus = points.find((p) => p.id === focusId);
    if (focus)
      m.setView([focus.latitude, focus.longitude], 10, { animate: false });
    else if (!fitted.current && points.length > 1) {
      // First data: frame the villages, with room for the bubbles.
      m.fitBounds(
        L.latLngBounds(points.map((p) => [p.latitude, p.longitude])).pad(0.18),
        { maxZoom: 10, animate: false },
      );
      fitted.current = true;
    }
    return () => cancelAnimationFrame(frame);
  }, [points, maxValue, selectedId, focusId, lang]);

  // Pulsing ring around the selected village.
  useEffect(() => {
    const m = map.current;
    pulse.current?.remove();
    pulse.current = null;
    const p = points.find((x) => x.id === selectedId);
    if (!m || !p) return;
    pulse.current = L.marker([p.latitude, p.longitude], {
      interactive: false,
      keyboard: false,
      icon: L.divIcon({
        className: 'map-pulse',
        html: '<i></i>',
        iconSize: [0, 0],
      }),
    }).addTo(m);
  }, [selectedId, points]);

  useEffect(() => {
    if (!flyTo || !map.current) return;
    const mk = markers.current.get(flyTo.id);
    if (!mk) return;
    map.current.flyTo(mk.getLatLng(), Math.max(map.current.getZoom(), 9.5), {
      duration: 0.8,
    });
  }, [flyTo]);

  return (
    <div
      ref={box}
      className={`village-map ${className}`}
      style={height != null ? { height } : undefined}
      role="region"
      aria-label={t('خريطة القرى', 'Villages map')}
    />
  );
}
