import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

export default function ClientePortal() {
  const navigate = useNavigate();
  const [usuario, setUsuario] = useState(null);
  const [avisoCorreo, setAvisoCorreo] = useState('');

  // Formulario para que el cliente haga un pedido
  const [producto, setProducto] = useState('');
  const [direccion, setDireccion] = useState('');
  const [pedidos, setPedidos] = useState(new Array());

  // Buscador de ID
  const [codigoBuscar, setCodigoBuscar] = useState('');
  const [errorBuscar, setErrorBuscar] = useState('');

  useEffect(() => {
    const u = JSON.parse(localStorage.getItem('routely_usuario_actual') || 'null');
    if (!u || u.rol !== 'cliente') {
      navigate('/login');
      return;
    }
    setUsuario(u);

    if (u.recienRegistrado) {
      setAvisoCorreo(
        `✉️ Correo de bienvenida enviado a ${u.email}: "¡Bienvenido a Routely! Tu cuenta de cliente ya está activa."`
      );
      localStorage.setItem('routely_usuario_actual', JSON.stringify({ ...u, recienRegistrado: false }));
    }

    const cargarPedidos = () => {
      const lista = JSON.parse(localStorage.getItem('routely_pedidos') || '[]');
      setPedidos(lista);
    };
    cargarPedidos();
    const timer = setInterval(cargarPedidos, 3000);
    return () => clearInterval(timer);
  }, [navigate]);

  const handleHacerPedido = (e) => {
    e.preventDefault();
    const listaActual = JSON.parse(localStorage.getItem('routely_pedidos') || '[]');
    const nuevoId = `PED-${101 + listaActual.length}`;

    const nuevoPedido = {
      id: nuevoId,
      cliente: `${usuario.nombre} (${producto})`,
      emailCliente: usuario.email,
      direccion,
      repartidor: 'Pendiente de asignar',
      estado: 'Pendiente',
      destino: null,
      coordsCarretera: new Array(),
      pasosRuta: new Array(),
      pasoActual: 0,
      segundosRestantes: 0,
    };

    const actualizada = [nuevoPedido, ...listaActual];
    localStorage.setItem('routely_pedidos', JSON.stringify(actualizada));
    setPedidos(actualizada);
    setCodigoBuscar(nuevoId);
    setProducto('');
    setDireccion('');

    setAvisoCorreo(
      `✉️ Correo enviado a ${usuario.email} con tu código de seguimiento: ${nuevoId}. El administrador asignará tu repartidor en breve.`
    );
  };

  const handleBuscarPedido = (e) => {
    e.preventDefault();
    const limpio = codigoBuscar.trim().toUpperCase();
    const existe = pedidos.find((p) => p.id === limpio);
    if (!existe) {
      setErrorBuscar('No existe ningún pedido con ese ID. Comprueba el correo que recibiste.');
      return;
    }
    setErrorBuscar('');
    navigate(`/tracking/${limpio}`);
  };
    if (!usuario) return null;

  const misPedidos = pedidos.filter((p) => p.emailCliente === usuario.email);

  return (
    <div className="min-h-screen bg-slate-100">
      <header className="bg-slate-900 text-white px-6 py-4 flex justify-between items-center">
        <div>
          <h1 className="text-xl font-bold text-blue-400">Routely · Área Cliente</h1>
          <p className="text-xs text-slate-400">Conectado como {usuario.email}</p>
        </div>
        <button
          onClick={() => {
            localStorage.removeItem('routely_usuario_actual');
            navigate('/login');
          }}
          className="text-xs bg-rose-600/20 text-rose-300 hover:bg-rose-600/30 px-3.5 py-2 rounded-lg transition cursor-pointer"
        >
          Cerrar sesión
        </button>
      </header>

      <main className="max-w-5xl mx-auto p-6 space-y-6">
        {avisoCorreo && (
          <div className="bg-emerald-600 text-white px-5 py-4 rounded-2xl shadow-lg flex justify-between items-center text-sm">
            <span className="font-medium">{avisoCorreo}</span>
            <button onClick={() => setAvisoCorreo('')} className="font-bold ml-4 cursor-pointer">
              ✕
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Tarjeta 1: Hacer un nuevo pedido */}
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
            <h2 className="text-lg font-bold text-slate-800 mb-1">Hacer un nuevo pedido</h2>
            <p className="text-xs text-slate-500 mb-4">
              Tu pedido entrará en el panel de gestión y recibirás el ID en tu correo.
            </p>
            <form onSubmit={handleHacerPedido} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">¿Qué pides?</label>
                <input
                  type="text"
                  required
                  value={producto}
                  onChange={(e) => setProducto(e.target.value)}
                  placeholder="Ej. Menú Burger + Bebida"
                  className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Dirección de entrega en Barcelona</label>
                <input
                  type="text"
                  required
                  value={direccion}
                  onChange={(e) => setDireccion(e.target.value)}
                  placeholder="Ej. Calle de Rosalía de Castro 32, 08025"
                  className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <button
                type="submit"
                className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2.5 rounded-xl text-sm transition cursor-pointer"
              >
                Confirmar pedido y enviar ID al correo
              </button>
            </form>
          </div>

          {/* Tarjeta 2: Buscar pedido por ID */}
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 flex flex-col justify-between">
            <div>
              <h2 className="text-lg font-bold text-slate-800 mb-1">Rastrear pedido en vivo</h2>
              <p className="text-xs text-slate-500 mb-4">
                Introduce el código (ej. <strong>PED-101</strong>) que te ha llegado al correo para ver el mapa en directo.
              </p>
              <form onSubmit={handleBuscarPedido} className="space-y-3">
                <input
                  type="text"
                  required
                  value={codigoBuscar}
                  onChange={(e) => setCodigoBuscar(e.target.value)}
                  placeholder="Ej. PED-101"
                  className="w-full px-4 py-2.5 border border-slate-300 rounded-xl text-sm uppercase outline-none focus:ring-2 focus:ring-blue-500"
                />
                {errorBuscar && <p className="text-xs text-rose-600 font-medium">{errorBuscar}</p>}
                <button
                  type="submit"
                  className="w-full bg-slate-900 hover:bg-slate-800 text-white font-semibold py-2.5 rounded-xl text-sm transition cursor-pointer"
                >
                  Ver mapa en directo →
                </button>
              </form>
            </div>

            {misPedidos.length > 0 && (
              <div className="mt-6 pt-4 border-t border-slate-100">
                <p className="text-xs font-semibold text-slate-500 mb-2">Tus pedidos recientes:</p>
                <div className="space-y-2">
                  {misPedidos.map((p) => (
                    <div key={p.id} className="flex justify-between items-center bg-slate-50 p-2.5 rounded-lg text-xs">
                      <div>
                        <strong className="text-blue-600">{p.id}</strong> · {p.estado}
                      </div>
                      <button
                        onClick={() => navigate(`/tracking/${p.id}`)}
                        className="text-blue-600 font-semibold hover:underline cursor-pointer"
                      >
                        Abrir mapa →
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
