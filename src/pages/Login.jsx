import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

export default function Login() {
  const navigate = useNavigate();
  const [esRegistro, setEsRegistro] = useState(false);
  const [nombre, setNombre] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorCorreo, setErrorCorreo] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    const correoLimpio = email.trim().toLowerCase();

    // 1. Detectar si es cuenta de administración (@adminroutely.com)
 if (correoLimpio === 'admin@routely.com') {
      if (esRegistro) {
        setErrorCorreo('La cuenta admin@routely.com ya existe. Inicia sesión directamente.');
        return;
      }
      if (password !== 'admin') {
        setErrorCorreo('Contraseña incorrecta para la cuenta de administrador.');
        return;
      }
      localStorage.setItem(
        'routely_usuario_actual',
        JSON.stringify({ email: correoLimpio, rol: 'admin', nombre: 'Administrador Routely' })
      );
      navigate('/dashboard');
      return;
    }
    // 2. Detectar si es cliente válido (@gmail.com o @palcam.cat)
    if (correoLimpio.endsWith('@gmail.com') || correoLimpio.endsWith('@palcam.cat')) {
      const usuarios = JSON.parse(localStorage.getItem('routely_clientes') || '[]');

      if (esRegistro) {
        const nuevoCliente = {
          nombre: nombre || correoLimpio.split('@').at(0),
          email: correoLimpio,
        };
        localStorage.setItem('routely_clientes', JSON.stringify([...usuarios, nuevoCliente]));
        localStorage.setItem(
          'routely_usuario_actual',
          JSON.stringify({ ...nuevoCliente, rol: 'cliente', recienRegistrado: true })
        );
      } else {
        const existente = usuarios.find((u) => u.email === correoLimpio);
        localStorage.setItem(
          'routely_usuario_actual',
          JSON.stringify({
            nombre: existente ? existente.nombre : correoLimpio.split('@').at(0),
            email: correoLimpio,
            rol: 'cliente',
            recienRegistrado: false,
          })
        );
      }

      navigate('/cliente');
      return;
    }

    // 3. Cualquier otro dominio no permitido
    setErrorCorreo('Usa un correo @adminroutely.com (empresa) o @gmail.com / @palcam.cat (cliente).');
  };
  return (
    <div className="min-h-screen bg-slate-100 flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white rounded-2xl shadow-xl p-8">
        <div className="text-center mb-6">
          <button
            onClick={() => navigate('/')}
            className="text-3xl font-extrabold text-blue-600 cursor-pointer"
          >
            Routely
          </button>
          <p className="text-slate-500 text-sm mt-1">
            {esRegistro ? 'Crea tu cuenta de cliente' : 'Acceso unificado para empresas y clientes'}
          </p>
        </div>

        {/* Selector Login / Registro */}
        <div className="grid grid-cols-2 bg-slate-100 p-1 rounded-xl mb-6 text-sm font-semibold">
          <button
            type="button"
            onClick={() => {
              setEsRegistro(false);
              setErrorCorreo('');
            }}
            className={`py-2 rounded-lg transition cursor-pointer ${
              !esRegistro ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-500'
            }`}
          >
            Iniciar sesión
          </button>
          <button
            type="button"
            onClick={() => {
              setEsRegistro(true);
              setErrorCorreo('');
            }}
            className={`py-2 rounded-lg transition cursor-pointer ${
              esRegistro ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-500'
            }`}
          >
            Registrarse
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {esRegistro && (
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Nombre completo</label>
              <input
                type="text"
                required
                value={nombre}
                onChange={(e) => setNombre(e.target.value)}
                placeholder="Ej. Aarón García"
                className="w-full px-4 py-2.5 border border-slate-300 rounded-xl text-sm outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Correo electrónico</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                setErrorCorreo('');
              }}
              placeholder="usuario@palcam.cat o admin@adminroutely.com"
              className="w-full px-4 py-2.5 border border-slate-300 rounded-xl text-sm outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Contraseña</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full px-4 py-2.5 border border-slate-300 rounded-xl text-sm outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {errorCorreo && (
            <p className="text-xs text-rose-600 bg-rose-50 p-3 rounded-xl font-medium">{errorCorreo}</p>
          )}

          <button
            type="submit"
            className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 rounded-xl transition cursor-pointer"
          >
            {esRegistro ? 'Crear cuenta y recibir correo' : 'Entrar'}
          </button>
        </form>

        <div className="mt-6 pt-5 border-t border-slate-200 text-center space-y-2">
          <p className="text-xs text-slate-400">
            <strong>Empresa:</strong> admin@routely.com · <strong>Cliente:</strong> @gmail.com / @palcam.cat
          </p>
          <button
            type="button"
            onClick={() => navigate('/')}
            className="text-xs text-blue-600 hover:underline font-medium cursor-pointer"
          >
            ¿Eres empresa nueva? Suscríbete por 5,00 € aquí →
          </button>
        </div>
      </div>
    </div>
  );
}
