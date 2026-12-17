import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

export default function Landing() {
  const navigate = useNavigate();
  const [modalPaypal, setModalPaypal] = useState(false);
  const [procesandoPago, setProcesandoPago] = useState(false);
  const [empresaNueva, setEmpresaNueva] = useState('');
  const [emailNuevo, setEmailNuevo] = useState('');

  const handleConfirmarPagoSandbox = (e) => {
    e.preventDefault();
    setProcesandoPago(true);

    // Simula la respuesta aprobada de la API de PayPal Sandbox (5,00 EUR)
    setTimeout(() => {
      localStorage.setItem(
        'routely_suscripcion',
        JSON.stringify({
          empresa: empresaNueva || 'Empresa Demo',
          email: emailNuevo || 'admin@empresa.com',
          plan: 'Plan Empresa 5,00 €',
          activa: true,
        })
      );
      setProcesandoPago(false);
      setModalPaypal(false);
      navigate('/dashboard');
    }, 1500);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-white flex flex-col">
      {/* Barra superior */}
      <header className="max-w-6xl w-full mx-auto px-6 py-5 flex justify-between items-center border-b border-slate-800">
        <div className="flex items-center gap-2">
          <span className="text-2xl font-extrabold text-blue-400">Routely</span>
          <span className="text-xs bg-blue-500/20 text-blue-300 px-2 py-0.5 rounded-full font-medium">
            SaaS Logístico
          </span>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate('/tracking')}
            className="text-xs sm:text-sm text-slate-300 hover:text-white px-3 py-2 transition cursor-pointer"
          >
            Rastrear un pedido
          </button>
          <button
            onClick={() => navigate('/login')}
            className="text-xs sm:text-sm bg-slate-800 hover:bg-slate-700 text-white font-semibold px-4 py-2 rounded-lg transition cursor-pointer"
          >
            Iniciar sesión
          </button>
        </div>
      </header>
              {/* Hero + Tarjeta de Precio 5,00 € */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-6 py-12 sm:py-20 grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
        <div className="space-y-6">
          <span className="inline-block bg-emerald-500/10 text-emerald-400 text-xs font-semibold px-3 py-1 rounded-full border border-emerald-500/20">
            ● Seguimiento GPS en directo para negocios locales
          </span>
          <h1 className="text-4xl sm:text-5xl font-extrabold leading-tight">
            Controla tus repartos en vivo por solo <span className="text-blue-400">5,00 €</span>
          </h1>
          <p className="text-slate-400 text-base sm:text-lg leading-relaxed">
            Asigna rutas por carretera, muestra a tus clientes dónde va su pedido en tiempo real y gestiona tu flota desde cualquier dispositivo sin complicaciones.
          </p>

          <ul className="space-y-3 text-sm text-slate-300">
            <li>✓ Mapa interactivo en tiempo real con rutas por calle</li>
            <li>✓ Enlace privado de seguimiento por pedido para tus clientes</li>
            <li>✓ Panel de control adaptable a ordenador, tablet y móvil</li>
          </ul>
        </div>

        {/* Tarjeta Plan Único 5,00 € */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-8 shadow-2xl max-w-md w-full mx-auto">
          <div className="flex justify-between items-center mb-4">
            <span className="text-sm font-bold uppercase tracking-wider text-blue-400">Plan Empresa</span>
            <span className="text-xs bg-amber-400/10 text-amber-300 px-2.5 py-1 rounded-full">
              PayPal Sandbox
            </span>
          </div>

          <div className="flex items-baseline gap-2 mb-6">
            <span className="text-5xl font-extrabold text-white">5,00 €</span>
            <span className="text-slate-400 text-sm">/ mes · acceso completo</span>
          </div>

          <p className="text-xs text-slate-400 mb-6">
            Activa tu cuenta de empresa al instante mediante pago seguro con PayPal y empieza a gestionar entregas hoy mismo.
          </p>

          <button
            onClick={() => setModalPaypal(true)}
            className="w-full bg-amber-400 hover:bg-amber-500 text-slate-950 font-extrabold py-3.5 rounded-xl transition shadow-lg cursor-pointer"
          >
            Suscribirse con PayPal · 5,00 €
          </button>

          <p className="text-center text-xs text-slate-500 mt-4">
            ¿Ya tienes cuenta?{' '}
            <button
              onClick={() => navigate('/login')}
              className="text-blue-400 hover:underline cursor-pointer"
            >
              Entra aquí
            </button>
          </p>
        </div>
      </main>

      {/* Modal Simulador PayPal Sandbox */}
      {modalPaypal && (
        <div className="fixed inset-0 bg-black/75 flex items-center justify-center p-4 z-50">
          <div className="bg-white text-slate-900 rounded-2xl max-w-md w-full p-6 shadow-2xl">
            <div className="flex justify-between items-center border-b border-slate-200 pb-3 mb-4">
              <div className="flex items-center gap-2">
                <span className="font-extrabold text-blue-900 text-lg">PayPal</span>
                <span className="text-xs bg-amber-100 text-amber-800 px-2 py-0.5 rounded font-semibold">
                  Sandbox
                </span>
              </div>
              <button
                onClick={() => setModalPaypal(false)}
                className="text-slate-400 hover:text-slate-700 font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="bg-slate-50 p-3 rounded-xl mb-4 flex justify-between items-center text-sm">
              <span className="text-slate-600">Suscripción Routely Empresa</span>
              <strong className="text-slate-900 text-base">5,00 EUR</strong>
            </div>

            <form onSubmit={handleConfirmarPagoSandbox} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Nombre de tu empresa</label>
                <input
                  type="text"
                  required
                  value={empresaNueva}
                  onChange={(e) => setEmpresaNueva(e.target.value)}
                  placeholder="Ej. Pizzería Barcelona"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Correo de administrador</label>
                <input
                  type="email"
                  required
                  value={emailNuevo}
                  onChange={(e) => setEmailNuevo(e.target.value)}
                  placeholder="admin@negocio.com"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <button
                type="submit"
                disabled={procesandoPago}
                className="w-full bg-blue-700 hover:bg-blue-800 disabled:bg-blue-400 text-white font-bold py-3 rounded-xl transition mt-2 cursor-pointer"
              >
                {procesandoPago ? 'Procesando pago en Sandbox...' : 'Confirmar pago de 5,00 € y entrar'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
