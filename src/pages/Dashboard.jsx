import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { MapContainer, TileLayer, Marker, Popup, Polyline } from 'react-leaflet';
import L from 'leaflet';

const crearIconoRepartidor = (vehiculo) => {
  const emoji = vehiculo.toLowerCase().includes('bici') ? '🚲' : '🛵';
  return L.divIcon({
    html: `<div style="background:#2563eb;color:white;border-radius:50%;width:36px;height:36px;display:flex;align-items:center;justify-content:center;font-size:18px;border:3px solid white;box-shadow:0 3px 8px rgba(0,0,0,0.35);">${emoji}</div>`,
    className: '',
    iconSize: L.point(36, 36),
    iconAnchor: L.point(18, 18),
  });
};

const iconoDestinoRojo = L.divIcon({
  html: `<div style="background:#dc2626;color:white;border-radius:50% 50% 50% 0;transform:rotate(-45deg);width:32px;height:32px;display:flex;align-items:center;justify-content:center;border:3px solid white;box-shadow:0 3px 8px rgba(0,0,0,0.35);"><span style="transform:rotate(45deg);font-size:14px;">📍</span></div>`,
  className: '',
  iconSize: L.point(32, 32),
  iconAnchor: L.point(16, 32),
});

function interpolarRutaPorTiempo(coordsCarretera, pasosTotales) {
  if (coordsCarretera.length < 2 || pasosTotales <= 1) return coordsCarretera;
  const distanciasAcum = new Array(1).fill(0);
  let distanciaTotal = 0;

  for (let i = 1; i < coordsCarretera.length; i++) {
    const p1 = coordsCarretera.at(i - 1);
    const p2 = coordsCarretera.at(i);
    const d = Math.hypot(p2.at(0) - p1.at(0), p2.at(1) - p1.at(1));
    distanciaTotal += d;
    distanciasAcum.push(distanciaTotal);
  }

  const puntosPorPaso = new Array();
  for (let paso = 0; paso <= pasosTotales; paso++) {
    const distObjetivo = (distanciaTotal * paso) / pasosTotales;
    let idx = distanciasAcum.findIndex((d) => d >= distObjetivo);
    if (idx <= 0) {
      puntosPorPaso.push(coordsCarretera.at(0));
    } else {
      const dPrev = distanciasAcum.at(idx - 1);
      const dNext = distanciasAcum.at(idx);
      const ratio = dNext === dPrev ? 0 : (distObjetivo - dPrev) / (dNext - dPrev);
      const p1 = coordsCarretera.at(idx - 1);
      const p2 = coordsCarretera.at(idx);
      puntosPorPaso.push([
        p1.at(0) + (p2.at(0) - p1.at(0)) * ratio,
        p1.at(1) + (p2.at(1) - p1.at(1)) * ratio,
      ]);
    }
  }
  return puntosPorPaso;
}
export default function Dashboard() {
  const navigate = useNavigate();
  const [seccionActiva, setSecionActiva] = useState('Mapa en Vivo');

  const [repartidores, setRepartidores] = useState(() => {
    try {
      const guardados = localStorage.getItem('routely_repartidores');
      return guardados
        ? JSON.parse(guardados)
        : [
            { id: 1, nombre: 'Carlos Gómez', vehiculo: 'Moto Yamaha 125', coords: [41.3874, 2.1686] },
            { id: 2, nombre: 'Laura Martín', vehiculo: 'Moto Eléctrica', coords: [41.3948, 2.1540] },
            { id: 3, nombre: 'David Ruiz', vehiculo: 'Bici Eléctrica', coords: [41.3790, 2.1400] },
          ];
    } catch {
      return [
        { id: 1, nombre: 'Carlos Gómez', vehiculo: 'Moto Yamaha 125', coords: [41.3874, 2.1686] },
        { id: 2, nombre: 'Laura Martín', vehiculo: 'Moto Eléctrica', coords: [41.3948, 2.1540] },
        { id: 3, nombre: 'David Ruiz', vehiculo: 'Bici Eléctrica', coords: [41.3790, 2.1400] },
      ];
    }
  });

  const [pedidos, setPedidos] = useState(() => {
    try {
      const guardados = localStorage.getItem('routely_pedidos');
      return guardados ? JSON.parse(guardados) : new Array();
    } catch {
      return new Array();
    }
  });

  const [pedidoSeleccionadoId, setPedidoSeleccionadoId] = useState(null);
  const [notificacion, setNotificacion] = useState(null);
  const [cliente, setCliente] = useState('');
  const [direccion, setDireccion] = useState('');
  const [repartidorAsignado, setRepartidorAsignado] = useState('Carlos Gómez');
  const [cargandoRuta, setCargandoRuta] = useState(false);

  useEffect(() => {
    localStorage.setItem('routely_repartidores', JSON.stringify(repartidores));
  }, [repartidores]);

  useEffect(() => {
    localStorage.setItem('routely_pedidos', JSON.stringify(pedidos));
  }, [pedidos]);
  useEffect(() => {
    const intervalo = setInterval(() => {
      setPedidos((prevPedidos) =>
        prevPedidos.map((pedido) => {
          if (pedido.estado !== 'En Ruta') return pedido;

          const nuevosSegundos = pedido.segundosRestantes - 10;
          const siguientePaso = pedido.pasoActual + 1;

          if (nuevosSegundos <= 0 || siguientePaso >= pedido.pasosRuta.length) {
            setNotificacion(
              `✅ ¡Entrega completada! El pedido ${pedido.id} (${pedido.cliente}) ha llegado a ${pedido.direccion}.`
            );
            setTimeout(() => setNotificacion(null), 7000);
            if (pedidoSeleccionadoId === pedido.id) setPedidoSeleccionadoId(null);
            return { ...pedido, estado: 'Entregado', segundosRestantes: 0 };
          }

          const nuevaCoord = pedido.pasosRuta.at(siguientePaso);
          setRepartidores((prevReps) =>
            prevReps.map((r) => (r.nombre === pedido.repartidor ? { ...r, coords: nuevaCoord } : r))
          );

          return { ...pedido, pasoActual: siguientePaso, segundosRestantes: nuevosSegundos };
        })
      );
    }, 10000);

    return () => clearInterval(intervalo);
  }, [pedidoSeleccionadoId]);

  const handleCrearPedido = async (e) => {
    e.preventDefault();
    setCargandoRuta(true);

    const repObj = repartidores.find((r) => r.nombre === repartidorAsignado);
    const origen = repObj ? repObj.coords : [41.3874, 2.1686];
    let destino = null;

    try {
      const limpia = direccion
        .replace(/\(.*?\)/g, '')
        .replace(/^calle\s+(de\s+)?/i, 'Carrer de ')
        .replace(/^avenida\s+(de\s+)?/i, 'Avinguda de ')
        .replace(/^paseo\s+(de\s+)?/i, 'Passeig de ')
        .trim();

      const soloCalle = limpia.split(',').at(0);
      const intentos = [`${soloCalle}, Barcelona`, limpia];

      for (const texto of intentos) {
        if (destino) break;
        const query = encodeURIComponent(texto);
        const urlGeo =
          'https://nominatim.' +
          'openstreetmap.org/search?format=json&limit=1&bounded=1&viewbox=2.05,41.47,2.23,41.32&q=' +
          query;
        const geoResp = await fetch(urlGeo);
        const geoData = await geoResp.json();
        if (geoData && geoData.length > 0) {
          destino = [parseFloat(geoData.at(0).lat), parseFloat(geoData.at(0).lon)];
        }
      }
    } catch {
      // Error de red
    }

    if (!destino) {
      alert('No se encontró esa calle en Barcelona. Prueba con otra.');
      setCargandoRuta(false);
      return;
    }
    try {
      const lon1 = origen.at(1);
      const lat1 = origen.at(0);
      const lon2 = destino.at(1);
      const lat2 = destino.at(0);

      const urlRuta =
        'https://router.' +
        'project-osrm.org/route/v1/driving/' +
        lon1 + ',' + lat1 + ';' + lon2 + ',' + lat2 +
        '?overview=full&geometries=geojson';
      const routeResp = await fetch(urlRuta);
      const routeData = await routeResp.json();

      if (!routeData.routes || routeData.routes.length === 0) {
        alert('No se pudo calcular la ruta por carretera.');
        setCargandoRuta(false);
        return;
      }

      const ruta = routeData.routes.at(0);
      const coordsCarretera = ruta.geometry.coordinates.map((c) => [c.at(1), c.at(0)]);
      const duracionSegundos = Math.max(30, Math.round(ruta.duration));
      const pasosTotales = Math.max(1, Math.ceil(duracionSegundos / 10));
      const pasosRuta = interpolarRutaPorTiempo(coordsCarretera, pasosTotales);

      const nuevoId = `PED-${101 + pedidos.length}`;
      const nuevoPedido = {
        id: nuevoId,
        cliente,
        direccion,
        repartidor: repartidorAsignado,
        estado: 'En Ruta',
        destino: coordsCarretera.at(-1),
        coordsCarretera,
        pasosRuta,
        pasoActual: 0,
        segundosRestantes: duracionSegundos,
      };

      setPedidos([nuevoPedido, ...pedidos]);
      setPedidoSeleccionadoId(nuevoId);
      setCliente('');
      setDireccion('');
    } catch {
      alert('Error al conectar con el servicio de rutas.');
    }

    setCargandoRuta(false);
  };

  const obtenerPolylineRestante = (ped, coordRepartidor) => {
    const idxCercano = ped.coordsCarretera.reduce((mejorIdx, punto, idx) => {
      const dActual = Math.hypot(punto.at(0) - coordRepartidor.at(0), punto.at(1) - coordRepartidor.at(1));
      const dMejor = Math.hypot(
        ped.coordsCarretera.at(mejorIdx).at(0) - coordRepartidor.at(0),
        ped.coordsCarretera.at(mejorIdx).at(1) - coordRepartidor.at(1)
      );
      return dActual < dMejor ? idx : mejorIdx;
    }, 0);
    return [coordRepartidor, ...ped.coordsCarretera.slice(idxCercano + 1)];
  };

  const formatearTiempo = (segundos) => {
    const mins = Math.floor(segundos / 60);
    const segs = segundos % 60;
    if (mins === 0) return `${segs} seg`;
    return segs > 0 ? `${mins} min ${segs} s` : `${mins} min`;
  };

  const pedidosEnCurso = pedidos.filter((p) => p.estado === 'En Ruta');
  const pedidoSeleccionado = pedidosEnCurso.find((p) => p.id === pedidoSeleccionadoId);
    const handleAsignarPedidoPendiente = async (pedidoPendiente, nombreRepartidor) => {
    setCargandoRuta(true);
    const repObj = repartidores.find((r) => r.nombre === nombreRepartidor);
    const origen = repObj ? repObj.coords : [41.3874, 2.1686];
    let destino = null;

    try {
      const limpia = pedidoPendiente.direccion
        .replace(/\(.*?\)/g, '')
        .replace(/^calle\s+(de\s+)?/i, 'Carrer de ')
        .trim();
      const query = encodeURIComponent(`${limpia.split(',').at(0)}, Barcelona`);
      const urlGeo =
        'https://nominatim.' +
        'openstreetmap.org/search?format=json&limit=1&bounded=1&viewbox=2.05,41.47,2.23,41.32&q=' +
        query;
      const geoResp = await fetch(urlGeo);
      const geoData = await geoResp.json();
      if (geoData && geoData.length > 0) {
        destino = [parseFloat(geoData.at(0).lat), parseFloat(geoData.at(0).lon)];
      }
    } catch {
      // Error de red
    }

    if (!destino) {
      alert('No se pudo localizar la dirección del cliente en Barcelona.');
      setCargandoRuta(false);
      return;
    }

    try {
      const urlRuta =
        'https://router.' +
        'project-osrm.org/route/v1/driving/' +
        origen.at(1) + ',' + origen.at(0) + ';' + destino.at(1) + ',' + destino.at(0) +
        '?overview=full&geometries=geojson';
      const routeResp = await fetch(urlRuta);
      const routeData = await routeResp.json();
      const ruta = routeData.routes.at(0);
      const coordsCarretera = ruta.geometry.coordinates.map((c) => [c.at(1), c.at(0)]);
      const duracionSegundos = Math.max(30, Math.round(ruta.duration));
      const pasosTotales = Math.max(1, Math.ceil(duracionSegundos / 10));
      const pasosRuta = interpolarRutaPorTiempo(coordsCarretera, pasosTotales);

      setPedidos((prev) =>
        prev.map((p) =>
          p.id === pedidoPendiente.id
            ? {
                ...p,
                repartidor: nombreRepartidor,
                estado: 'En Ruta',
                destino: coordsCarretera.at(-1),
                coordsCarretera,
                pasosRuta,
                pasoActual: 0,
                segundosRestantes: duracionSegundos,
              }
            : p
        )
      );
      setPedidoSeleccionadoId(pedidoPendiente.id);
    } catch {
      alert('Error al calcular la ruta por carretera.');
    }
    setCargandoRuta(false);
  };


  
  return (
    <div className="min-h-screen bg-slate-100 flex">
      <aside className="w-64 bg-slate-900 text-white flex flex-col justify-between p-6">
        <div>
          <h2 className="text-2xl font-bold text-blue-400 mb-8">Routely</h2>
          <nav className="space-y-2">
            {['Mapa en Vivo', 'Pedidos', 'Repartidores', 'Flota'].map((item) => (
              <button
                key={item}
                onClick={() => setSecionActiva(item)}
                className={`w-full text-left px-4 py-2.5 rounded-lg transition cursor-pointer ${
                  seccionActiva === item ? 'bg-blue-600 text-white font-semibold' : 'text-slate-300 hover:bg-slate-800'
                }`}
              >
                {item}
              </button>
            ))}
          </nav>
        </div>

        <div className="space-y-2 border-t border-slate-800 pt-4">
          <button
            onClick={() => navigate('/tracking')}
            className="w-full text-left px-4 py-2 text-sm text-emerald-400 hover:bg-slate-800 rounded-lg transition cursor-pointer"
          >
            Ver vista Cliente →
          </button>
          <button
            onClick={() => navigate('/')}
            className="w-full text-left px-4 py-2 text-sm text-rose-400 hover:bg-slate-800 rounded-lg transition cursor-pointer"
          >
            Cerrar sesión
          </button>
        </div>
      </aside>

      <main className="flex-1 p-8 overflow-y-auto">
        {notificacion && (
          <div className="mb-6 bg-emerald-600 text-white px-5 py-3.5 rounded-xl shadow-lg flex justify-between items-center">
            <span className="font-semibold text-sm">{notificacion}</span>
            <button onClick={() => setNotificacion(null)} className="text-white/80 hover:text-white font-bold ml-4 cursor-pointer">
              ✕
            </button>
          </div>
        )}

        <header className="flex justify-between items-center mb-6">
          <div>
            <h1 className="text-2xl font-bold text-slate-800">{seccionActiva}</h1>
            <p className="text-sm text-slate-500">Seguimiento en tiempo real por carretera (refresco cada 10s)</p>
          </div>
          <span className="bg-blue-100 text-blue-700 text-xs font-semibold px-3 py-1.5 rounded-full">
            ⏱ Tiempo Real · 10s
          </span>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div className="bg-white p-5 rounded-xl shadow-sm border border-slate-200">
            <p className="text-sm text-slate-500">En Ruta</p>
            <p className="text-3xl font-bold text-blue-600 mt-1">{pedidosEnCurso.length}</p>
          </div>
          <div className="bg-white p-5 rounded-xl shadow-sm border border-slate-200">
            <p className="text-sm text-slate-500">Repartidores Libres</p>
            <p className="text-3xl font-bold text-amber-500 mt-1">{repartidores.length - pedidosEnCurso.length}</p>
          </div>
          <div className="bg-white p-5 rounded-xl shadow-sm border border-slate-200">
            <p className="text-sm text-slate-500">Entregados Hoy</p>
            <p className="text-3xl font-bold text-emerald-600 mt-1">
              {pedidos.filter((p) => p.estado === 'Entregado').length}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
          <div className="lg:col-span-2 bg-white p-4 rounded-xl shadow-sm border border-slate-200 h-96 flex flex-col">
            <div className="flex justify-between items-center mb-3">
              <h3 className="font-semibold text-slate-700">Mapa de Barcelona</h3>
              {pedidoSeleccionado ? (
                <span className="text-xs bg-blue-600 text-white px-3 py-1 rounded-full font-semibold">
                  🕒 {pedidoSeleccionado.id}: Llega en {formatearTiempo(pedidoSeleccionado.segundosRestantes)}
                </span>
              ) : (
                <span className="text-xs text-slate-400">
                  {pedidosEnCurso.length === 0 ? 'Mapa limpio · Añade una entrega' : 'Clica un ID para ver tiempo restante'}
                </span>
              )}
            </div>

            <div className="flex-1 rounded-lg overflow-hidden z-0">
              <MapContainer center={[41.3874, 2.1686]} zoom={13} className="h-full w-full">
                <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />

                {pedidosEnCurso.map((ped) => {
                  const rep = repartidores.find((r) => r.nombre === ped.repartidor);
                  const esSeleccionado = ped.id === pedidoSeleccionadoId;
                  const polylineCalle = rep ? obtenerPolylineRestante(ped, rep.coords) : ped.coordsCarretera;

                  return (
                    <div key={ped.id}>
                      {rep && (
                        <Marker position={rep.coords} icon={crearIconoRepartidor(rep.vehiculo)}>
                          <Popup>
                            <strong>{rep.nombre}</strong> ({rep.vehiculo})
                            <br />
                            {ped.id} · Llega en {formatearTiempo(ped.segundosRestantes)}
                          </Popup>
                        </Marker>
                      )}

                      <Marker position={ped.destino} icon={iconoDestinoRojo}>
                        <Popup>
                          <strong>Destino {ped.id}</strong>
                          <br />
                          {ped.cliente} — {ped.direccion}
                        </Popup>
                      </Marker>

                      <Polyline
                        positions={polylineCalle}
                        pathOptions={{
                          color: esSeleccionado ? '#2563eb' : '#94a3b8',
                          weight: esSeleccionado ? 5 : 3,
                        }}
                      />
                    </div>
                  );
                })}
              </MapContainer>
            </div>
          </div>

          <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
            <h3 className="font-semibold text-slate-800 mb-4">Nueva Entrega Manual</h3>
            <form onSubmit={handleCrearPedido} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Nombre del Cliente</label>
                <input
                  type="text"
                  required
                  value={cliente}
                  onChange={(e) => setCliente(e.target.value)}
                  placeholder="Ej. Cafetería Born"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Calle en Barcelona</label>
                <input
                  type="text"
                  required
                  value={direccion}
                  onChange={(e) => setDireccion(e.target.value)}
                  placeholder="Ej. Calle de Rosalía de Castro 32"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Repartidor</label>
                <select
                  value={repartidorAsignado}
                  onChange={(e) => setRepartidorAsignado(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg outline-none focus:ring-2 focus:ring-blue-500"
                >
                  {repartidores.map((r) => (
                    <option key={r.id} value={r.nombre}>
                      {r.nombre} ({r.vehiculo})
                    </option>
                  ))}
                </select>
              </div>
              <button
                type="submit"
                disabled={cargandoRuta}
                className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white text-sm font-semibold py-2.5 rounded-lg transition cursor-pointer"
              >
                {cargandoRuta ? 'Trazando carretera...' : '+ Iniciar Entrega'}
              </button>
            </form>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
          <div className="p-4 border-b border-slate-200">
            <h3 className="font-semibold text-slate-800">Historial y Entregas Activas</h3>
          </div>
          {pedidos.length === 0 ? (
            <p className="p-6 text-sm text-slate-400 text-center">No hay entregas registradas.</p>
          ) : (
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-slate-500">
                <tr>
                  <th className="py-3 px-4">ID</th>
                  <th className="py-3 px-4">Cliente</th>
                  <th className="py-3 px-4">Dirección</th>
                  <th className="py-3 px-4">Repartidor</th>
                  <th className="py-3 px-4">Estado</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {pedidos.map((p) => (
                  <tr key={p.id} className={pedidoSeleccionadoId === p.id ? 'bg-blue-50' : 'hover:bg-slate-50'}>
                     <td className="py-3 px-4">
                      <button
                        onClick={() => {
                          const enlace = `${window.location.origin}/tracking/${p.id}`;
                          navigator.clipboard.writeText(enlace);
                          setNotificacion(`🔗 Enlace copiado para enviar por correo al cliente: ${enlace}`);
                          setTimeout(() => setNotificacion(null), 6000);
                        }}
                        className="text-xs bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium px-2.5 py-1.5 rounded-lg border border-slate-300 transition cursor-pointer"
                      >
                        📋 Copiar enlace
                      </button>
                    </td>
                    <td className="py-3 px-4">{p.cliente}</td>
                    <td className="py-3 px-4 text-slate-600">{p.direccion}</td>
                    <td className="py-3 px-4">{p.repartidor}</td>
                    <td className="py-3 px-4">
                      {p.estado === 'Pendiente' ? (
                        <button
                          onClick={() => handleAsignarPedidoPendiente(p, repartidorAsignado)}
                          className="px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-100 text-amber-800 hover:bg-amber-200 cursor-pointer"
                        >
                          ⚡ Asignar a {repartidorAsignado.split(' ').at(0)}
                        </button>
                      ) : p.estado === 'En Ruta' ? (
                        <span className="px-2.5 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-700">
                          En ruta · {formatearTiempo(p.segundosRestantes)}
                        </span>
                      ) : (
                        <span className="px-2.5 py-1 rounded-full text-xs font-medium bg-emerald-100 text-emerald-700">
                          ✓ Entregado
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </main>
    </div>
  );
}