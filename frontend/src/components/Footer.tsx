'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { motion, AnimatePresence } from 'framer-motion';
import { ShieldCheck, X } from 'lucide-react';
import { getActiveRntDocument } from '@/lib/payload';

export default function Footer() {
  const [rntModalOpen, setRntModalOpen] = useState(false);
  const [rntDoc, setRntDoc] = useState<{ url: string; vigencia: string }>({
    url: '/images/RNT-trazamapas-2026.pdf',
    vigencia: '2026',
  });

  useEffect(() => {
    getActiveRntDocument().then((doc) => {
      if (doc?.url) {
        setRntDoc({
          url: doc.url,
          vigencia: doc.vigencia || '2026',
        });
      }
    });
  }, []);

  useEffect(() => {
    if (rntModalOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setRntModalOpen(false);
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = '';
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [rntModalOpen]);

  return (
    <>
    <footer className="w-full mt-auto font-sans">
      
      {/* Upper Main Footer Container with 80px top/bottom padding and 20px minimum side padding */}
      <div className="bg-surface-white border-t border-[#2c0054]/15 py-[80px]">
        <div className="max-w-[1280px] mx-auto px-5 sm:px-8">
          
          {/* Clean 4-Column Evenly Distributed Layout across full container width */}
          <div className="flex flex-col sm:grid sm:grid-cols-2 lg:flex lg:flex-row justify-between items-start gap-8 lg:gap-10 w-full">
            
            {/* Column 1: Brand Logo & About Us */}
            <div className="w-full lg:max-w-[320px] flex flex-col">
              <Link href="/" className="inline-block mb-2.5 group">
                <Image 
                  src="/images/trazamapas logo.webp" 
                  alt="TrazaMapas Logo" 
                  width={280} 
                  height={80} 
                  className="h-[64px] sm:h-[68px] w-auto object-contain transition-transform group-hover:scale-105"
                  style={{ width: 'auto' }}
                />
              </Link>

              <h4 className="font-heading font-bold text-base text-brand-primary mb-2.5">
                Sobre Nosotros
              </h4>
              <p className="text-smoke text-sm font-light leading-relaxed">
                Tu agencia de viajes de confianza al norte de Saltillo. Especialistas en la magia Disney, paquetes todo incluido de playa, circuitos internacionales y boletos de avión.
              </p>

              {/* Redes Sociales */}
              <div className="flex items-center gap-3 pt-4">
                <a
                  href="https://wa.me/528443409914"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-10.5 h-10.5 sm:w-11 sm:h-11 rounded-full bg-[#2C0054]/8 text-[#2C0054] flex items-center justify-center hover:bg-[#25D366] hover:text-white transition-all duration-200 hover:scale-105 shadow-xs"
                  aria-label="WhatsApp TrazaMapas"
                  title="WhatsApp"
                >
                  <svg className="w-5.5 h-5.5 fill-current" viewBox="0 0 24 24"><path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946.003-6.556 5.338-11.891 11.893-11.891 3.181.001 6.167 1.24 8.413 3.488 2.245 2.248 3.481 5.236 3.48 8.414-.003 6.557-5.338 11.892-11.893 11.892-1.99-.001-3.951-.5-5.688-1.448l-6.305 1.654zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884-.001 2.225.651 3.891 1.746 5.634l-.999 3.648 3.742-.981zm11.387-5.464c-.074-.124-.272-.198-.57-.347-.297-.149-1.758-.868-2.031-.967-.272-.099-.47-.149-.669.149-.198.297-.768.967-.941 1.165-.173.198-.347.223-.644.074-.297-.149-1.255-.462-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.297-.347.446-.521.151-.172.2-.296.3-.495.099-.198.05-.372-.025-.521-.075-.148-.669-1.611-.916-2.206-.242-.579-.487-.501-.669-.51l-.57-.01c-.198 0-.52.074-.792.372s-1.04 1.016-1.04 2.479 1.065 2.876 1.213 3.074c.149.198 2.095 3.2 5.076 4.487.709.306 1.263.489 1.694.626.712.226 1.36.194 1.872.118.571-.085 1.758-.719 2.006-1.413.248-.695.248-1.29.173-1.414z" /></svg>
                </a>
                <a
                  href="https://www.facebook.com/agenciadeviajessaltillotrazamapas/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-10.5 h-10.5 sm:w-11 sm:h-11 rounded-full bg-[#2C0054]/8 text-[#2C0054] flex items-center justify-center hover:bg-[#1877F2] hover:text-white transition-all duration-200 hover:scale-105 shadow-xs"
                  aria-label="Facebook TrazaMapas"
                  title="Facebook"
                >
                  <svg className="w-5.5 h-5.5 fill-current" viewBox="0 0 24 24"><path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" /></svg>
                </a>
                <a
                  href="https://www.instagram.com/trazamapas/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-10.5 h-10.5 sm:w-11 sm:h-11 rounded-full bg-[#2C0054]/8 text-[#2C0054] flex items-center justify-center hover:bg-gradient-to-tr hover:from-[#f09433] hover:via-[#dc2743] hover:to-[#bc1888] hover:text-white transition-all duration-200 hover:scale-105 shadow-xs"
                  aria-label="Instagram TrazaMapas"
                  title="Instagram"
                >
                  <svg className="w-5.5 h-5.5 fill-current" viewBox="0 0 24 24"><path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z" /></svg>
                </a>
                <a
                  href="https://www.tiktok.com/@trazamapas?is_from_webapp=1&sender_device=pc"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-10.5 h-10.5 sm:w-11 sm:h-11 rounded-full bg-[#2C0054]/8 text-[#2C0054] flex items-center justify-center hover:bg-black hover:text-white transition-all duration-200 hover:scale-105 shadow-xs"
                  aria-label="TikTok TrazaMapas"
                  title="TikTok"
                >
                  <svg className="w-5.5 h-5.5 fill-current" viewBox="0 0 24 24"><path d="M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z"/></svg>
                </a>
              </div>
            </div>

            {/* Column 2: Services / Servicios */}
            <div className="w-full lg:w-auto flex flex-col">
              <h4 className="font-heading font-bold text-base text-brand-primary mb-4">
                Servicios
              </h4>
              <ul className="space-y-2.5 text-sm">
                <li>
                  <Link href="/bodas" className="text-smoke hover:text-brand-primary transition-colors inline-flex items-center gap-1.5 group">
                    <span className="text-[#F4B92A] font-bold text-xs group-hover:translate-x-0.5 transition-transform">›</span>
                    <span>Bodas en Playa</span>
                  </Link>
                </li>
                <li>
                  <Link href="/disney" className="text-smoke hover:text-brand-primary transition-colors inline-flex items-center gap-1.5 group">
                    <span className="text-[#F4B92A] font-bold text-xs group-hover:translate-x-0.5 transition-transform">›</span>
                    <span>Parques Disney</span>
                  </Link>
                </li>
                <li>
                  <Link href="/viajes" className="text-smoke hover:text-brand-primary transition-colors inline-flex items-center gap-1.5 group">
                    <span className="text-[#F4B92A] font-bold text-xs group-hover:translate-x-0.5 transition-transform">›</span>
                    <span>Todo Incluido</span>
                  </Link>
                </li>
                <li>
                  <Link href="/viajes" className="text-smoke hover:text-brand-primary transition-colors inline-flex items-center gap-1.5 group">
                    <span className="text-[#F4B92A] font-bold text-xs group-hover:translate-x-0.5 transition-transform">›</span>
                    <span>Circuitos Globales</span>
                  </Link>
                </li>
                <li>
                  <Link href="/destinos" className="text-smoke hover:text-brand-primary transition-colors inline-flex items-center gap-1.5 group">
                    <span className="text-[#F4B92A] font-bold text-xs group-hover:translate-x-0.5 transition-transform">›</span>
                    <span>Viajes Nacionales</span>
                  </Link>
                </li>
                <li>
                  <Link href="/viajes" className="text-smoke hover:text-brand-primary transition-colors inline-flex items-center gap-1.5 group">
                    <span className="text-[#F4B92A] font-bold text-xs group-hover:translate-x-0.5 transition-transform">›</span>
                    <span>Vuelos & eSIM</span>
                  </Link>
                </li>
              </ul>
            </div>

            {/* Column 3: Company / Empresa */}
            <div className="w-full lg:w-auto flex flex-col">
              <h4 className="font-heading font-bold text-base text-brand-primary mb-4">
                Empresa
              </h4>
              <ul className="space-y-2.5 text-sm">
                <li>
                  <Link href="/" className="text-smoke hover:text-brand-primary transition-colors inline-flex items-center gap-1.5 group">
                    <span className="text-[#F4B92A] font-bold text-xs group-hover:translate-x-0.5 transition-transform">›</span>
                    <span>Inicio</span>
                  </Link>
                </li>
                <li>
                  <Link href="/viajes" className="text-smoke hover:text-brand-primary transition-colors inline-flex items-center gap-1.5 group">
                    <span className="text-[#F4B92A] font-bold text-xs group-hover:translate-x-0.5 transition-transform">›</span>
                    <span>Viajes</span>
                  </Link>
                </li>
                <li>
                  <Link href="/nosotros" className="text-smoke hover:text-brand-primary transition-colors inline-flex items-center gap-1.5 group">
                    <span className="text-[#F4B92A] font-bold text-xs group-hover:translate-x-0.5 transition-transform">›</span>
                    <span>Nosotros</span>
                  </Link>
                </li>
                <li>
                  <Link href="/consejos" className="text-smoke hover:text-brand-primary transition-colors inline-flex items-center gap-1.5 group">
                    <span className="text-[#F4B92A] font-bold text-xs group-hover:translate-x-0.5 transition-transform">›</span>
                    <span>Blog</span>
                  </Link>
                </li>
                <li>
                  <Link href="/contacto" className="text-smoke hover:text-brand-primary transition-colors inline-flex items-center gap-1.5 group">
                    <span className="text-[#F4B92A] font-bold text-xs group-hover:translate-x-0.5 transition-transform">›</span>
                    <span>Contacto</span>
                  </Link>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => setRntModalOpen(true)}
                    className="text-smoke hover:text-brand-primary transition-colors inline-flex items-center gap-1.5 group cursor-pointer"
                    title="Registro Nacional de Turismo"
                  >
                    <span className="text-[#F4B92A] font-bold text-xs group-hover:translate-x-0.5 transition-transform">›</span>
                    <span>RNT (Registro Nacional)</span>
                  </button>
                </li>
              </ul>
            </div>

            {/* Column 4: Contact Us / Contáctanos */}
            <div className="w-full lg:w-auto flex flex-col">
              <h4 className="font-heading font-bold text-base text-brand-primary mb-4">
                Contáctanos
              </h4>
              <div className="space-y-3 text-sm">
                <div>
                  <span className="block text-[11px] font-semibold uppercase tracking-wider text-brand-primary/70 mb-0.5">
                    Llamar / WhatsApp:
                  </span>
                  <a href="tel:8443409914" className="text-cinder font-medium hover:text-brand-primary hover:underline transition">
                    844-340-9914
                  </a>
                </div>

                <div>
                  <span className="block text-[11px] font-semibold uppercase tracking-wider text-brand-primary/70 mb-0.5">
                    Correo electrónico:
                  </span>
                  <a href="mailto:agenciadeviajes@trazamapas.com.mx" className="text-cinder font-medium hover:text-brand-primary hover:underline transition break-words">
                    agenciadeviajes@trazamapas.com.mx
                  </a>
                </div>

                <div>
                  <span className="block text-[11px] font-semibold uppercase tracking-wider text-brand-primary/70 mb-0.5">
                    Ubicación:
                  </span>
                  <a href="https://maps.google.com/?q=Av.+La+Salle+437,+La+Salle,+25240+Saltillo,+Coah." target="_blank" rel="noopener noreferrer" className="text-cinder font-medium hover:text-brand-primary hover:underline transition">
                    Av. La Salle #437, Saltillo, Coah.
                  </a>
                </div>
              </div>
            </div>

          </div>
        </div>
      </div>

      {/* Sub-Footer Dark Purple Bar */}
      <div className="bg-[#2C0054] text-white/80 py-5">
        <div className="max-w-[1280px] mx-auto px-5 sm:px-8 flex flex-col md:flex-row items-center justify-between gap-4 text-xs font-sans">
          {/* Left: Standard Privacy & Policy Links and Copyright */}
          <div className="flex flex-col gap-1.5 text-center md:text-left">
            <div className="flex flex-wrap justify-center md:justify-start items-center gap-2 sm:gap-3 text-white/70">
              <Link href="#" className="hover:text-white transition">Aviso de Privacidad</Link>
              <span className="text-white/30">|</span>
              <Link href="#" className="hover:text-white transition">Términos y Condiciones</Link>
              <span className="text-white/30">|</span>
              <Link href="#" className="hover:text-white transition">Políticas de Reservación</Link>
            </div>
            <p className="text-white/60 text-[11px]">© {new Date().getFullYear()} TrazaMapas. Todos los derechos reservados.</p>
          </div>

          {/* Right: Developer Credits */}
          <div className="flex flex-col items-center md:items-end gap-1 shrink-0">
            <span className="text-[10px] font-medium tracking-wider uppercase text-white/60">
              DESARROLLADO POR
            </span>
            <Image
              src="/images/credits-logo.png"
              alt="Desarrollado por"
              width={110}
              height={44}
              className="w-[110px] h-auto object-contain transition-opacity hover:opacity-100 opacity-90"
            />
          </div>
        </div>
      </div>
    </footer>

    {/* RNT (Registro Nacional de Turismo) Modal Popup */}
    <AnimatePresence>
      {rntModalOpen && (
        <div
          className="fixed inset-0 bg-[#2C0054]/75 backdrop-blur-md z-[100] flex items-center justify-center p-3 sm:p-5"
          onClick={() => setRntModalOpen(false)}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 15 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 15 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-[24px] w-full max-w-4xl h-[90vh] max-h-[850px] shadow-2xl border border-[#2C0054]/15 flex flex-col overflow-hidden relative"
          >
            {/* Header */}
            <div className="bg-white px-5 sm:px-7 py-4 border-b border-[#2C0054]/10 flex items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-[12px] bg-[#2C0054] text-[#F4B92A] flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="font-heading font-bold text-base sm:text-lg text-[#2C0054] truncate">
                      Registro Nacional de Turismo (RNT)
                    </h3>
                    <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#2C0054]/5 text-[#2C0054] border border-[#2C0054]/10 shrink-0">
                      Constancia Oficial SECTUR
                    </span>
                  </div>
                  <p className="text-xs text-smoke font-normal truncate hidden sm:block">
                    TrazaMapas • Agencia de Viajes Certificada y Registrada ante el Gobierno de México
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  onClick={() => setRntModalOpen(false)}
                  className="w-9 h-9 rounded-full bg-[#f7f5f8] text-[#2C0054] hover:bg-[#2C0054] hover:text-white flex items-center justify-center transition-colors cursor-pointer"
                  aria-label="Cerrar modal"
                >
                  <X className="w-4.5 h-4.5" />
                </button>
              </div>
            </div>

            {/* Body: Embedded PDF */}
            <div className="flex-1 w-full bg-[#323639] relative overflow-hidden">
              <iframe
                src={`${rntDoc.url}#toolbar=1&navpanes=0`}
                title="Registro Nacional de Turismo - TrazaMapas"
                className="w-full h-full border-0"
              />
            </div>

            {/* Footer */}
            <div className="bg-[#f7f5f8] px-5 sm:px-7 py-3 border-t border-[#2C0054]/10 flex flex-col sm:flex-row items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-2 text-xs text-smoke font-light text-center sm:text-left">
                <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0 inline-block animate-pulse" />
                <span>Documento oficial con validez nacional vigente para el ejercicio {rntDoc.vigencia}.</span>
              </div>
              <button
                onClick={() => setRntModalOpen(false)}
                className="w-full sm:w-auto px-5 py-1.5 rounded-[10px] bg-[#2C0054] text-[#F4B92A] hover:bg-black text-xs font-bold transition-colors cursor-pointer"
              >
                Cerrar
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
    </>
  );
}
