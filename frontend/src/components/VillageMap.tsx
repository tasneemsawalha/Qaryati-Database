import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import type { FeatureCollection } from 'geojson';
import region from '../assets/region.json';

// Offline base map: coastline, lakes and the Jordan River from Natural Earth
// (public domain), so the map needs no external tile service.
export interface MapPoint {
  id: number;
  name: string;
  governorate: string;
  latitude: number;
  longitude: number;
  verified: boolean;
}

const BOUNDS: L.LatLngBoundsExpression = [
  [29.4, 33.7],
  [33.5, 36.5],
];

// Reference labels for orientation (approximate city centres).
const CITIES: [string, number, number][] = [
  ['جنين', 32.461, 35.3],
  ['طولكرم', 32.31, 35.03],
  ['نابلس', 32.222, 35.262],
  ['قلقيلية', 32.19, 34.97],
  ['سلفيت', 32.085, 35.18],
  ['رام الله', 31.903, 35.204],
  ['أريحا', 31.857, 35.444],
  ['القدس', 31.778, 35.235],
  ['بيت لحم', 31.705, 35.2],
  ['الخليل', 31.532, 35.099],
  ['غزة', 31.502, 34.467],
];
const WATER_LABELS: [string, number, number][] = [
  ['البحر المتوسط', 32.2, 34.3],
  ['البحر الميت', 31.5, 35.49],
];

export default function VillageMap({
  points,
  focusId,
  height = 520,
  onSelect,
  flyTo,
}: {
  points: MapPoint[];
  focusId?: number;
  height?: number;
  onSelect?: (id: number) => void;
  flyTo?: { id: number; nonce: number } | null;
}) {
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const markers = useRef(new Map<number, L.CircleMarker>());

  useEffect(() => {
    if (!box.current) return;
    const m = L.map(box.current, {
      zoomSnap: 0.25,
      minZoom: 7,
      maxZoom: 11,
      maxBounds: BOUNDS,
      maxBoundsViscosity: 0.8,
      attributionControl: true,
    });
    m.attributionControl.setPrefix(false);
    m.attributionControl.addAttribution('Natural Earth');
    L.geoJSON(region as FeatureCollection, {
      interactive: false,
      style: (f) => {
        const kind = f?.properties?.kind;
        if (kind === 'land')
          return {
            color: '#cdbb9c',
            weight: 1,
            fillColor: '#f6efe4',
            fillOpacity: 1,
          };
        if (kind === 'lake')
          return {
            color: '#8fb8d8',
            weight: 1,
            fillColor: '#c9e0f0',
            fillOpacity: 1,
          };
        return { color: '#8fb8d8', weight: 2, fill: false };
      },
    }).addTo(m);
    for (const [name, lat, lng] of CITIES)
      L.marker([lat, lng], {
        interactive: false,
        icon: L.divIcon({
          className: 'map-city',
          html: `<span>${name}</span>`,
          iconSize: [0, 0],
        }),
      }).addTo(m);
    for (const [name, lat, lng] of WATER_LABELS)
      L.marker([lat, lng], {
        interactive: false,
        icon: L.divIcon({
          className: 'map-water',
          html: `<span>${name}</span>`,
          iconSize: [0, 0],
        }),
      }).addTo(m);
    m.fitBounds([
      [31.2, 34.3],
      [32.6, 35.6],
    ]);
    map.current = m;
    return () => {
      m.remove();
      map.current = null;
    };
  }, []);

  useEffect(() => {
    const m = map.current;
    if (!m) return;
    markers.current.forEach((mk) => mk.remove());
    markers.current.clear();
    for (const p of points) {
      const focused = p.id === focusId;
      const mk = L.circleMarker([p.latitude, p.longitude], {
        radius: focused ? 10 : 7,
        color: '#fffaf3',
        weight: 2,
        fillColor: p.verified ? '#5b7330' : '#d42a6b',
        fillOpacity: 1,
      }).addTo(m);
      // Names come from the API: set as text, never as HTML.
      const label = document.createElement('div');
      label.className = 'map-tip';
      const title = document.createElement('b');
      title.textContent = p.name;
      const sub = document.createElement('small');
      sub.textContent = `${p.governorate} · ${p.verified ? 'موثّق' : 'مسودة'}`;
      label.append(title, document.createElement('br'), sub);
      mk.bindTooltip(label, {
        direction: 'top',
        offset: [0, -8],
        permanent: focused,
      });
      if (onSelect) mk.on('click', () => onSelect(p.id));
      markers.current.set(p.id, mk);
    }
    const focus = points.find((p) => p.id === focusId);
    if (focus) m.setView([focus.latitude, focus.longitude], 9.5);
  }, [points, focusId, onSelect]);

  useEffect(() => {
    if (!flyTo || !map.current) return;
    const mk = markers.current.get(flyTo.id);
    if (!mk) return;
    map.current.flyTo(mk.getLatLng(), 10, { duration: 0.8 });
    mk.openTooltip();
  }, [flyTo]);

  return <div ref={box} className="village-map" style={{ height }} />;
}
