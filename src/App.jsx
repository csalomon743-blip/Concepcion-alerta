import React, { useEffect, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { initializeApp } from 'firebase/app';
import { getFirestore, collection, addDoc, onSnapshot, query, orderBy } from 'firebase/firestore';

// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyBxr8D2MR-EopN3lNTwlE2mrzqRPHNOT0Y",
  authDomain: "alerta---concepcion.firebaseapp.com",
  projectId: "alerta---concepcion",
  storageBucket: "alerta---concepcion.firebasestorage.app",
  messagingSenderId: "728415582161",
  appId: "1:728415582161:web:310f226b24fbd10fdd12f0",
  measurementId: "G-HG6HKKG7GS"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

export default function App() {
  const [map, setMap] = useState(null);
  const [reportes, setReportes] = useState([]);
  const [tipo, setTipo] = useState('Inundación');
  const [barrio, setBarrio] = useState('');
  const [detalle, setDetalle] = useState('');
  const [coords, setCoords] = useState([-23.4000, -57.4333]);

  useEffect(() => {
    const mapa = L.map('mapa-concepcion').setView([-23.4000, -57.4333], 13);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap'
    }).addTo(mapa);

    mapa.on('click', (e) => {
      setCoords([e.latlng.lat, e.latlng.lng]);
    });

    setMap(mapa);
    return () => mapa.remove();
  }, []);

  useEffect(() => {
    const q = query(collection(db, 'reportes'), orderBy('creadoEn', 'desc'));
    const unsub = onSnapshot(q, (snapshot) => {
      setReportes(snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() })));
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    if (!map) return;
    map.eachLayer((layer) => {
      if (layer instanceof L.CircleMarker) {
        map.removeLayer(layer);
      }
    });
    reportes.forEach((r) => {
      if (r.lat && r.lng) {
        L.circleMarker([r.lat, r.lng], { radius: 8 }).addTo(map).bindPopup(`<b>${r.tipo}</b><br/>${r.barrio || ''}`);
      }
    });
  }, [map, reportes]);

  async function enviarReporte(e) {
    e.preventDefault();
    if (!detalle.trim()) return;
    await addDoc(collection(db, 'reportes'), {
      tipo,
      barrio: barrio.trim(),
      detalle: detalle.trim(),
      lat: coords[0],
      lng: coords[1],
      creadoEn: Date.now()
    });
    setBarrio('');
    setDetalle('');
  }

  return (
    <div style={{ fontFamily: 'sans-serif', maxWidth: 800, margin: '0 auto', padding: 16 }}>
      <h1>Concepción Alerta</h1>
      <p>Tocá el mapa para elegir punto: {coords[0].toFixed(4)}, {coords[1].toFixed(4)}</p>
      <div id="mapa-concepcion" style={{ height: 340, width: '100%', borderRadius: 8, marginBottom: 16 }} />

      <form onSubmit={enviarReporte} style={{ display: 'grid', gap: 10, marginBottom: 24 }}>
        <select value={tipo} onChange={(e) => setTipo(e.target.value)} style={{ padding: 8 }}>
          <option value="Inundación">Inundación</option>
          <option value="Calle cortada">Calle cortada</option>
          <option value="Cable caído">Cable caído</option>
        </select>
        <input
          type="text"
          placeholder="Barrio o referencia en Concepción"
          value={barrio}
          onChange={(e) => setBarrio(e.target.value)}
          style={{ padding: 8 }}
        />
        <input
          type="text"
          placeholder="Describí brevemente lo que pasa..."
          value={detalle}
          onChange={(e) => setDetalle(e.target.value)}
          style={{ padding: 8 }}
        />
        <button type="submit" style={{ padding: 10, cursor: 'pointer' }}>Enviar alerta</button>
      </form>

      <h2>Reportes recientes</h2>
      {reportes.map((r) => (
        <div key={r.id} style={{ border: '1px solid #ccc', borderRadius: 6, padding: 10, marginBottom: 8 }}>
          <strong>{r.tipo}</strong> {r.barrio ? `— ${r.barrio}` : ''}
          <p style={{ margin: '4px 0 0' }}>{r.detalle}</p>
        </div>
      ))}
    </div>
  );
}
