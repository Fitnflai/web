import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAppStore } from '@/store/useAppStore'
import { useTranslation } from '@/i18n/useTranslation'
import { T } from '@/components/ui/Typography'
import { Footer } from '@/components/layout/Footer'
import {
  IconChevronDown,
  IconDeviceMobile,
  IconMail,
  IconTrash,
  IconShieldCheck,
} from '@tabler/icons-react'

const SUPPORT_EMAIL = 'info@fitnflai.com'

const SpainFlag = () => (
  <svg viewBox="0 0 750 500" className="w-4.5 h-3 rounded-sm object-cover shadow-sm inline-block shrink-0">
    <rect width="750" height="500" fill="#c60b1e" />
    <rect y="125" width="750" height="250" fill="#fbe122" />
    <rect x="150" y="175" width="50" height="120" fill="#c60b1e" rx="5" />
    <path d="M140 175 h70 v20 h-70 z" fill="#fbe122" />
  </svg>
)

const USAFlag = () => (
  <svg viewBox="0 0 7410 3900" className="w-4.5 h-3 rounded-sm object-cover shadow-sm inline-block shrink-0">
    <rect width="7410" height="3900" fill="#b22234" />
    <path d="M0,300 h7410 M0,900 h7410 M0,1500 h7410 M0,2100 h7410 M0,2700 h7410 M0,3300 h7410" stroke="#fff" strokeWidth="300" />
    <rect width="2964" height="2100" fill="#3c3b6e" />
    <g fill="#fff">
      <circle cx="494" cy="350" r="80" /><circle cx="1482" cy="350" r="80" /><circle cx="2470" cy="350" r="80" />
      <circle cx="988" cy="700" r="80" /><circle cx="1976" cy="700" r="80" />
      <circle cx="494" cy="1050" r="80" /><circle cx="1482" cy="1050" r="80" /><circle cx="2470" cy="1050" r="80" />
      <circle cx="988" cy="1400" r="80" /><circle cx="1976" cy="1400" r="80" />
      <circle cx="494" cy="1750" r="80" /><circle cx="1482" cy="1750" r="80" /><circle cx="2470" cy="1750" r="80" />
    </g>
  </svg>
)

export function EliminarCuentaPage() {
  const navigate = useNavigate()
  const { language, setLanguage } = useAppStore()
  const { t } = useTranslation()

  const [isPlanesDropdownOpen, setIsPlanesDropdownOpen] = useState(false)
  const [isLangDropdownOpen, setIsLangDropdownOpen] = useState(false)

  const isSpanish = language === 'ES'

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [])

  return (
    <div className="min-h-screen bg-gray-950 text-white font-sans antialiased relative overflow-hidden">
      {/* Background Watermark */}
      <div
        className="absolute top-0 left-0 w-full h-full pointer-events-none opacity-[0.08] bg-cover bg-center z-0"
        style={{
          backgroundImage: "url('/images/home-bg.png')",
          backgroundAttachment: 'fixed',
        }}
      />

      {/* Header */}
      <nav className="sticky top-0 z-50 bg-gray-900 bg-opacity-80 backdrop-blur-md shadow-lg border-b border-gray-900">
        <div className="container mx-auto px-6 py-4 flex justify-between items-center">
          <div
            onClick={() => navigate('/')}
            className="flex items-center cursor-pointer select-none group shrink-0"
          >
            <img
              src="/images/logo.png"
              alt="Fitnflai Logo"
              className="h-8 object-contain transform group-hover:scale-105 transition-transform duration-300"
            />
          </div>

          <div className="hidden md:flex space-x-8 items-center">
            <div className="relative">
              <button
                onClick={() => setIsPlanesDropdownOpen(!isPlanesDropdownOpen)}
                className="text-gray-300 hover:text-orange-400 transition duration-300 font-semibold flex items-center gap-1"
              >
                <span>{t('landing.header.plans')}</span>
                <IconChevronDown size={14} className={`transform transition-transform ${isPlanesDropdownOpen ? 'rotate-180' : ''}`} />
              </button>
              {isPlanesDropdownOpen && (
                <div className="absolute left-0 mt-2 w-56 bg-gray-900 border border-gray-800 rounded-xl shadow-2xl py-2 z-50 text-left">
                  {[
                    { id: 'trail-running', label: isSpanish ? 'Trail running' : 'Trail Running' },
                    { id: 'ciclismo-de-ruta', label: isSpanish ? 'Ciclismo de ruta' : 'Road Cycling' },
                    { id: 'mtb', label: isSpanish ? 'MTB (Ciclismo de montaña)' : 'MTB (Mountain Cycling)' },
                    { id: 'triatlon', label: isSpanish ? 'Triatlón' : 'Triathlon' },
                    { id: 'senderismo', label: isSpanish ? 'Senderismo' : 'Hiking & Trekking' },
                    { id: 'entrenamiento-funcional', label: isSpanish ? 'Entrenamiento funcional' : 'Functional Training' },
                  ].map((p) => (
                    <button
                      key={p.id}
                      onClick={() => {
                        setIsPlanesDropdownOpen(false)
                        navigate(`/planes/${p.id}`)
                      }}
                      className="block w-full text-left px-4 py-2 text-xs font-semibold text-gray-300 hover:bg-gray-800 hover:text-orange-400 transition"
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              )}
            </div>
            <button onClick={() => navigate('/precios')} className="text-gray-300 hover:text-orange-400 transition duration-300 font-semibold">{t('landing.header.pricing')}</button>
            <button onClick={() => navigate('/caracteristicas')} className="text-gray-300 hover:text-orange-400 transition duration-300 font-semibold">{t('landing.header.features')}</button>
            <button onClick={() => navigate('/coaches')} className="text-gray-300 hover:text-orange-400 transition duration-300 font-semibold">{t('landing.header.coaches')}</button>
            <button onClick={() => navigate('/#soporte')} className="text-gray-300 hover:text-orange-400 transition duration-300 font-semibold">{t('landing.header.support')}</button>
          </div>

          {/* Language Selector Dropdown */}
          <div className="flex items-center space-x-4">
            <div className="relative">
              <button
                onClick={() => setIsLangDropdownOpen(!isLangDropdownOpen)}
                className="text-gray-300 hover:text-orange-400 transition duration-300 font-semibold flex items-center gap-2 px-3 py-1.5 rounded-lg hover:bg-gray-800/40 border border-transparent hover:border-gray-800"
              >
                {isSpanish ? <SpainFlag /> : <USAFlag />}
                <span>{isSpanish ? 'ES' : 'EN'}</span>
                <IconChevronDown size={14} className={`transform transition-transform ${isLangDropdownOpen ? 'rotate-180' : ''}`} />
              </button>
              {isLangDropdownOpen && (
                <div className="absolute right-0 mt-2 w-32 bg-gray-900 border border-gray-800 rounded-xl shadow-2xl py-1.5 z-50 text-left">
                  <button
                    onClick={() => {
                      setLanguage('ES')
                      setIsLangDropdownOpen(false)
                    }}
                    className={`flex items-center gap-2 w-full text-left px-3 py-2 text-xs font-semibold hover:bg-gray-850 hover:text-orange-400 transition ${isSpanish ? 'text-orange-400 font-bold bg-gray-850/50' : 'text-gray-300'}`}
                  >
                    <SpainFlag /> Español
                  </button>
                  <button
                    onClick={() => {
                      setLanguage('EN')
                      setIsLangDropdownOpen(false)
                    }}
                    className={`flex items-center gap-2 w-full text-left px-3 py-2 text-xs font-semibold hover:bg-gray-850 hover:text-orange-400 transition ${!isSpanish ? 'text-orange-400 font-bold bg-gray-850/50' : 'text-gray-300'}`}
                  >
                    <USAFlag /> English
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main className="py-16 md:py-24 px-6 relative z-10">
        <div className="container mx-auto max-w-4xl bg-gray-900/40 backdrop-blur-md border border-gray-800/80 rounded-3xl p-8 md:p-12 shadow-2xl">
          {/* Header Title Section */}
          <div className="border-b border-gray-800 pb-8 mb-10 text-center md:text-left">
            <T.H1 className="text-3xl md:text-5xl font-black mb-4 tracking-tight text-white leading-tight">
              {isSpanish ? 'ELIMINACIÓN DE CUENTA Y DATOS' : 'ACCOUNT & DATA DELETION'}
            </T.H1>
            <T.P className="text-orange-500 font-bold text-sm tracking-wide uppercase mb-2">
              {isSpanish ? 'SOLICITUD DE BAJA EN LA APLICACIÓN FITNFLAI' : 'DELETION REQUEST FOR THE FITNFLAI APPLICATION'}
            </T.P>
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mt-6 text-xs text-gray-400 font-medium">
              <span>
                <strong>{isSpanish ? 'Responsable:' : 'Controller:'}</strong> MEDICALHUB S.A.S. (FITNFLAI)
              </span>
              <span>
                <strong>{isSpanish ? 'Última actualización:' : 'Last update:'}</strong> {isSpanish ? 'Diciembre 2026' : 'December 2026'}
              </span>
            </div>
          </div>

          <div className="space-y-10 text-sm md:text-base text-gray-300 leading-relaxed">
            <p>
              {isSpanish
                ? 'En FITNFLAI podés solicitar la eliminación permanente de tu cuenta y de tus datos personales asociados en cualquier momento, eligiendo cualquiera de las dos vías disponibles:'
                : 'At FITNFLAI, you can request the permanent deletion of your account and associated personal data at any time through either of the following two methods:'}
            </p>

            {/* Two Deletion Channels */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* In-app deletion */}
              <div className="bg-gray-950/60 border border-gray-800 rounded-2xl p-6 space-y-4">
                <div className="flex items-center gap-3 text-white font-bold text-lg">
                  <div className="p-2.5 rounded-xl bg-orange-500/15 text-orange-400 border border-orange-500/20">
                    <IconDeviceMobile size={22} />
                  </div>
                  <h2>{isSpanish ? '1. Desde la app' : '1. From the app'}</h2>
                </div>
                <p className="text-gray-300 text-sm">
                  {isSpanish
                    ? 'Si todavía tenés instalada la aplicación FITNFLAI, podés eliminar tu cuenta directamente siguiendo esta ruta:'
                    : 'If you still have the FITNFLAI app installed, you can delete your account directly by navigating to:'}
                </p>
                <div className="bg-gray-900 border border-gray-800 rounded-xl px-4 py-3 text-orange-400 font-semibold text-sm text-center">
                  {isSpanish ? 'Perfil / Configuración → Eliminar cuenta' : 'Profile / Settings → Delete account'}
                </div>
              </div>

              {/* Email deletion */}
              <div className="bg-gray-950/60 border border-gray-800 rounded-2xl p-6 space-y-4">
                <div className="flex items-center gap-3 text-white font-bold text-lg">
                  <div className="p-2.5 rounded-xl bg-orange-500/15 text-orange-400 border border-orange-500/20">
                    <IconMail size={22} />
                  </div>
                  <h2>{isSpanish ? '2. Vía email' : '2. Via email'}</h2>
                </div>
                <p className="text-gray-300 text-sm">
                  {isSpanish
                    ? 'Si ya desinstalaste la app o no podés acceder a tu cuenta, escribinos desde el correo electrónico registrado en FITNFLAI a:'
                    : 'If you have already uninstalled the app or cannot access your account, email us from the address registered in FITNFLAI at:'}
                </p>
                <a
                  href={`mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(
                    isSpanish ? 'Solicitud de eliminación de cuenta FITNFLAI' : 'FITNFLAI Account Deletion Request'
                  )}`}
                  className="block bg-gray-900 hover:bg-gray-800 border border-gray-800 hover:border-orange-500/50 rounded-xl px-4 py-3 text-orange-400 font-semibold text-sm text-center transition-colors"
                >
                  {SUPPORT_EMAIL}
                </a>
                <p className="text-xs text-gray-400">
                  {isSpanish
                    ? 'Indicá en el asunto "Eliminación de cuenta" junto con tu nombre completo para verificar tu identidad y procesar la baja.'
                    : 'Include "Account deletion" in the subject line along with your full name so we can verify your identity and process the request.'}
                </p>
              </div>
            </div>

            {/* Data deleted & retained */}
            <div className="space-y-6 pt-2">
              <div className="bg-gray-950/40 border border-gray-800/80 rounded-2xl p-6 space-y-3">
                <div className="flex items-center gap-2.5 text-white font-bold text-lg">
                  <IconTrash size={20} className="text-orange-400 shrink-0" />
                  <h2>{isSpanish ? '¿Qué datos se eliminan?' : 'What data is deleted?'}</h2>
                </div>
                <p className="text-gray-300 text-sm md:text-base">
                  {isSpanish
                    ? 'Al confirmar la eliminación, se borran de forma permanente tu cuenta y credenciales de acceso, tu perfil de usuario, tus datos antropométricos (peso, altura, métricas físicas y datos de salud asociados), evaluaciones y todas tus rutinas, planes de entrenamiento e historial de progreso.'
                    : 'Upon confirming deletion, your account and login credentials, user profile, anthropometric data (weight, height, physical metrics, and associated health data), assessments, and all your routines, training plans, and progress history are permanently deleted.'}
                </p>
              </div>

              <div className="bg-gray-950/40 border border-gray-800/80 rounded-2xl p-6 space-y-3">
                <div className="flex items-center gap-2.5 text-white font-bold text-lg">
                  <IconShieldCheck size={20} className="text-orange-400 shrink-0" />
                  <h2>{isSpanish ? '¿Se conserva algún dato?' : 'Is any data retained?'}</h2>
                </div>
                <p className="text-gray-300 text-sm md:text-base">
                  {isSpanish
                    ? 'Toda tu información personal y de entrenamiento se elimina de forma permanente. Únicamente podrán conservarse, cuando corresponda, registros mínimos de facturación o suscripción (en caso de haber contratado el Plan Premium) y registros técnicos indispensables por obligación legal, tributaria o de seguridad, exclusivamente durante el plazo exigido por la normativa aplicable, tras lo cual se eliminan o anonimizan definitivamente.'
                    : 'All of your personal and training data is permanently deleted. Only minimal billing or subscription records (if you subscribed to the Premium Plan) and essential technical logs required by legal, tax, or security obligations may be retained, strictly for the period mandated by applicable law, after which they are permanently deleted or anonymized.'}
                </p>
              </div>
            </div>

            {/* Privacy policy cross-link */}
            <p className="text-xs md:text-sm text-gray-400">
              {isSpanish ? 'Para más información sobre el tratamiento de tus datos personales, consultá nuestra ' : 'For more information about how we process your personal data, please review our '}
              <button
                onClick={() => navigate('/politica-privacidad')}
                className="text-orange-400 hover:underline font-semibold"
              >
                {isSpanish ? 'Política de Privacidad' : 'Privacy Policy'}
              </button>
              .
            </p>
          </div>

          {/* Bottom Action / Return Button */}
          <div className="mt-12 pt-8 border-t border-gray-800 flex flex-col md:flex-row items-center justify-between gap-4">
            <T.P className="text-xs text-gray-500 text-center md:text-left">
              {isSpanish ? 'MEDICALHUB S.A.S. — Todos los derechos reservados.' : 'MEDICALHUB S.A.S. — All rights reserved.'}
            </T.P>
            <button
              onClick={() => navigate('/')}
              className="px-6 py-2.5 bg-gray-800 hover:bg-orange-500 text-white hover:text-white font-bold rounded-full transition-all duration-300 text-xs shadow-md border border-gray-700 hover:border-orange-500 hover:scale-105"
            >
              {isSpanish ? 'Volver al Inicio' : 'Return to Home'}
            </button>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  )
}
