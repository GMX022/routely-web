import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { MapContainer, TileLayer, Marker, Popup, Polyline } from 'react-leaflet';
import L from 'leaflet';

const crearIconoVehiculo = (vehiculo = '') => {
  const emoji = vehiculo.toLowerCase().includes('bici') ? '🚲' : '🛵';
  return L.divIcon({
    html: `<div style="background:#2563eb;color:white;border-radius:50%;width:38px;height:38px;display:flex;align-items:center;justify-content:center;font-size:19px;border:3px solid white;box-shadow:0 3px 8px rgba(0,0,0,0.35);">${emoji}</div>`,
    className: '',
    iconSize: L.point(38, 38),
    iconAnchor: L.point(19, 19),
  });
};

const iconoDestino = L.divIcon({
  html: `<div style="background:#dc2626;color:white;border-radius:50% 50% 50% 0;transform:rotate(-45deg);width:34px;height:34px;display:flex;align-items:center;justify-content:center;border:3px solid white;box-shadow:0 3px 8px rgba(0,0,0,0.35);"><span style="transform:rotate(45deg);font-size:15px;">📍</span></div>`,
  className: '',
  iconSize: L.point(34, 34),
  iconAnchor: L.point(17, 34),
});

export default function Tracking() {
  const { orderId } = useParams();
  const navigate = useNavigate();
  const [pedidos, setPedidos] = useState(new Array());
  const [repartidores, setRepartidores] = useState(new Array());
  const [codigoInput, setCodigoInput] = useState(orderId || '');
  const [idBuscado, setIdBuscado] = useState(orderId ? orderId.toUpperCase() : '');
  const [errorBusqueda, setErrorBusqueda] = useState(false);

  useEffect(() => {
    if (orderId) {
      setIdBuscado(orderId.toUpperCase());
      setCodigoInput(orderId.toUpperCase());
    }
  }, [orderId]);

  useEffect(() => {
    const sincronizar = () => {
      try {
        const listaPedidos = JSON.parse(localStorage.getItem('routely_pedidos') || '[]');
        const listaReps = JSON.parse(localStorage.getItem('routely_repartidores') || '[]');
        setPedidos(listaPedidos);
        setRepartidores(listaReps);
      } catch {
        // Ignora errores de lectura
      }
    };

    sincronizar();
    const reloj = setInterval(sincronizar, 2000);
    return () => clearInterval(reloj);
  }, []);

  const handleBuscar = (e) => {
    e.preventDefault();
    const limpio = codigoInput.trim().toUpperCase();
    const existe = pedidos.some((p) => p.id === limpio);
    if (!existe) {
      setErrorBusqueda(true);
      setIdBuscado('');
    } else {
      setErrorBusqueda(false);
      setIdBuscado(limpio);
      navigate(`/tracking/${limpio}`);
    }
  };

  const pedidoActivo = pedidos.find((p) => p.id === idBuscado);
  const repartidor = pedidoActivo
    ? repartidores.find((r) => r.nombre === pedidoActivo.repartidor)
    : null;

  const formatearETA = (segundos) => {
    if (!segundos || segundos <= 0) return '¡Llegando ahora!';
    const mins = Math.floor(segundos / 60);
    const segs = segundos % 60;
    if (mins === 0) return `${segs} seg`;
    return segs > 0 ? `${mins} min ${segs} s` : `${mins} min`;
  };

  const obtenerRutaRestante = (ped, coordRep) => {
    if (!ped.coordsCarretera || !coordRep) return new Array();
    const idxCercano = ped.coordsCarretera.reduce((mejorIdx, punto, idx) => {
      const dActual = Math.hypot(punto.at(0) - coordRep.at(0), punto.at(1) - coordRep.at(1));
      const dMejor = Math.hypot(
        ped.coordsCarretera.at(mejorIdx).at(0) - coordRep.at(0),
        ped.coordsCarretera.at(mejorIdx).at(1) - coordRep.at(1)
      );
      return dActual < dMejor ? idx : mejorIdx;
    }, 0);
    return [coordRep, ...ped.coordsCarretera.slice(idxCercano + 1)];
  };
  return (
    <div className="min-h-screen bg-slate-100 flex flex-col items-center justify-start sm:justify-center p-0 sm:p-6">
      <div className="w-full max-w-3xl bg-white sm:rounded-2xl shadow-xl overflow-hidden flex flex-col min-h-screen sm:min-h-0">
        <header className="bg-slate-900 text-white px-5 py-4 flex justify-between items-center">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-blue-400">Routely</h1>
            <p className="text-xs text-slate-400">Portal de seguimiento para clientes</p>
          </div>
          {pedidoActivo && (
            <button
              onClick={() => {
                setIdBuscado('');
                setCodigoInput('');
                navigate('/tracking');
              }}
              className="text-xs bg-slate-800 hover:bg-slate-700 text-slate-200 px-3 py-1.5 rounded-lg transition cursor-pointer"
            >
              Buscar otro ID
            </button>
          )}
        </header>

        {!pedidoActivo ? (
          <div className="p-8 sm:p-12 flex-1 flex flex-col justify-center items-center text-center">
            <div className="max-w-md w-full space-y-5">
              <span className="text-4xl">✉️</span>
              <h2 className="text-xl font-bold text-slate-800">Localiza tu envío en directo</h2>
              <p className="text-sm text-slate-500">
                Introduce el código de seguimiento que has recibido en tu correo electrónico (ej. <strong>PED-101</strong>).
              </p>

              <form onSubmit={handleBuscar} className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  required
                  value={codigoInput}
                  onChange={(e) => setCodigoInput(e.target.value)}
                  placeholder="Ej. PED-101"
                  className="flex-1 px-4 py-2.5 border border-slate-300 rounded-xl text-sm uppercase outline-none focus:ring-2 focus:ring-blue-500"
                />
                <button
                  type="submit"
                  className="bg-blue-600 hover:bg-blue-700 text-white font-semibold px-6 py-2.5 rounded-xl text-sm transition cursor-pointer"
                >
                  Rastrear pedido
                </button>
              </form>

              {errorBusqueda && (
                <p className="text-xs text-rose-600 font-medium bg-rose-50 py-2 px-3 rounded-lg">
                  No encontramos ningún pedido con ese código. Revisa el correo e inténtalo de nuevo.
                </p>
              )}
            </div>
          </div>
        ) : (
          <div className="p-5 sm:p-7 space-y-6">
            <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-blue-600 bg-blue-50 px-2.5 py-1 rounded-md">
                  Pedido {pedidoActivo.id}
                </span>
                <h2 className="text-xl font-bold text-slate-800 mt-2">{pedidoActivo.cliente}</h2>
                <p className="text-sm text-slate-500">📍 {pedidoActivo.direccion}</p>
              </div>

              <div className="bg-slate-900 text-white px-4 py-3 rounded-xl text-left sm:text-right">
                <p className="text-xs text-slate-400">
                  {pedidoActivo.estado === 'En Ruta' ? 'Llegada estimada' : 'Estado del pedido'}
                </p>
                <p className="text-lg sm:text-xl font-bold text-emerald-400">
                  {pedidoActivo.estado === 'En Ruta'
                    ? formatearETA(pedidoActivo.segundosRestantes)
                    : 'Entregado ✓'}
                </p>
              </div>
            </div>

            <div className="bg-slate-50 p-4 rounded-xl border border-slate-200">
              <div className="flex justify-between text-xs sm:text-sm font-semibold mb-2">
                <span className="text-emerald-600">✓ Preparado</span>
                <span className={pedidoActivo.estado === 'En Ruta' ? 'text-blue-600' : 'text-emerald-600'}>
                  {pedidoActivo.estado === 'En Ruta' ? '🛵 En camino' : '✓ En camino'}
                </span>
                <span className={pedidoActivo.estado === 'Entregado' ? 'text-emerald-600' : 'text-slate-400'}>
                  {pedidoActivo.estado === 'Entregado' ? '✓ Entregado' : '○ Entregado'}
                </span>
              </div>
              <div className="w-full bg-slate-200 h-2.5 rounded-full overflow-hidden">
                <div
                  className={`h-full transition-all duration-500 ${
                    pedidoActivo.estado === 'Entregado' ? 'w-full bg-emerald-500' : 'w-2/3 bg-blue-600'
                  }`}
                />
              </div>
            </div>

            <div className="h-72 sm:h-96 rounded-xl overflow-hidden border border-slate-200 shadow-inner z-0">
              <MapContainer center={pedidoActivo.destino} zoom={14} className="h-full w-full">
                <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
                <Marker position={pedidoActivo.destino} icon={iconoDestino}>
                  <Popup>Tu dirección: {pedidoActivo.direccion}</Popup>
                </Marker>

                {pedidoActivo.estado === 'En Ruta' && repartidor && (
                  <>
                    <Marker position={repartidor.coords} icon={crearIconoVehiculo(repartidor.vehiculo)}>
                      <Popup>{repartidor.nombre} va hacia tu dirección</Popup>
                    </Marker>
                    <Polyline
                      positions={obtenerRutaRestante(pedidoActivo, repartidor.coords)}
                      pathOptions={{ color: '#2563eb', weight: 5 }}
                    />
                  </>
                )}
              </MapContainer>
            </div>

            <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 flex flex-col sm:flex-row sm:justify-between sm:items-center gap-2 text-sm">
              <div>
                <span className="text-slate-500">Repartidor asignado: </span>
                <strong className="text-slate-800">{pedidoActivo.repartidor}</strong>
              </div>
              <div>
                <span className="text-slate-500">Vehículo: </span>
                <strong className="text-slate-800">{repartidor ? repartidor.vehiculo : 'Moto'}</strong>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
