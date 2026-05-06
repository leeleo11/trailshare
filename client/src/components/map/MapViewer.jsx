import { MapContainer, TileLayer, GeoJSON } from 'react-leaflet';

function computeCenter(geojson) {
  if (!geojson || !geojson.geometry) return [30, 110];
  const coords = geojson.geometry.coordinates;
  if (!coords || coords.length === 0) return [0, 0];
  const lats = coords.map(c => c[1]);
  const lngs = coords.map(c => c[0]);
  const sum = arr => arr.reduce((a, b) => a + b, 0);
  return [sum(lats) / lats.length, sum(lngs) / lngs.length];
}

export default function MapViewer({ geojson, height = '400px' }) {
  const parsed = typeof geojson === 'string' ? JSON.parse(geojson || '{}') : geojson;
  const center = computeCenter(parsed);

  return (
    <div style={{ height, width: '100%', borderRadius: '8px', overflow: 'hidden' }}>
      <MapContainer center={center} zoom={13} style={{ height: '100%', width: '100%' }}>
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OSM</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        {parsed.geometry && <GeoJSON data={parsed} />}
      </MapContainer>
    </div>
  );
}
