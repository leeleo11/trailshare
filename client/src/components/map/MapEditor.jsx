import { useState, useCallback } from 'react';
import { MapContainer, TileLayer, Polyline, Marker, useMapEvents } from 'react-leaflet';

function MapClickHandler({ onClick }) {
  useMapEvents({
    click(e) {
      onClick([e.latlng.lat, e.latlng.lng]);
    }
  });
  return null;
}

export default function MapEditor({ initialGeojson, onChange, height = '400px' }) {
  const parseInitial = () => {
    if (!initialGeojson) return [];
    try {
      const parsed = typeof initialGeojson === 'string' ? JSON.parse(initialGeojson) : initialGeojson;
      if (parsed.geometry && parsed.geometry.coordinates) {
        return parsed.geometry.coordinates.map(([lng, lat]) => [lat, lng]);
      }
    } catch { /* ignore */ }
    return [];
  };

  const [waypoints, setWaypoints] = useState(parseInitial);
  const defaultCenter = waypoints.length > 0 ? waypoints[0] : [30, 110];

  const toGeojson = useCallback((wpts) => {
    if (wpts.length < 2) return '';
    return JSON.stringify({
      type: 'Feature',
      geometry: {
        type: 'LineString',
        coordinates: wpts.map(([lat, lng]) => [lng, lat])
      },
      properties: {}
    });
  }, []);

  const addWaypoint = useCallback((latlng) => {
    setWaypoints(prev => {
      const updated = [...prev, latlng];
      onChange(toGeojson(updated));
      return updated;
    });
  }, [onChange, toGeojson]);

  const undoLast = () => {
    setWaypoints(prev => {
      const updated = prev.slice(0, -1);
      onChange(toGeojson(updated));
      return updated;
    });
  };

  const clearAll = () => {
    setWaypoints([]);
    onChange('');
  };

  return (
    <div>
      <div style={{ height, width: '100%', borderRadius: '8px', overflow: 'hidden', marginBottom: '8px' }}>
        <MapContainer center={defaultCenter} zoom={13} style={{ height: '100%', width: '100%' }}>
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OSM</a>'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <MapClickHandler onClick={addWaypoint} />
          {waypoints.map((wp, i) => (
            <Marker key={i} position={wp} />
          ))}
          {waypoints.length >= 2 && <Polyline positions={waypoints} color="#22c55e" />}
        </MapContainer>
      </div>
      <div className="map-editor-controls">
        <span>{waypoints.length} 个航点</span>
        <button type="button" className="btn btn-sm btn-secondary" onClick={undoLast} disabled={waypoints.length === 0}>撤销上一点</button>
        <button type="button" className="btn btn-sm btn-danger" onClick={clearAll} disabled={waypoints.length === 0}>清空</button>
      </div>
      <p className="map-hint">在地图上点击添加航点，连接成徒步路线</p>
    </div>
  );
}
