"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Github, ArrowRight, CheckCircle2, Timer, Music } from "lucide-react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SmoothScroll } from "@/components/smooth-scroll";
import { TempoIntro } from "@/components/landing/tempo-intro";
import { WhatsNew } from "@/components/landing/whats-new";

function ScrollReveal({ children, className = "" }: { children: React.ReactNode, className?: string }) {
  const [isVisible, setIsVisible] = useState(false);
  const domRef = useRef<HTMLDivElement>(null);
  
  useEffect(() => {
    const observer = new IntersectionObserver((entries) => {
      if (entries[0].isIntersecting) {
        setIsVisible(true);
        if (domRef.current) observer.unobserve(domRef.current);
      }
    }, { threshold: 0.15, rootMargin: "0px 0px -50px 0px" });
    
    if (domRef.current) observer.observe(domRef.current);
    
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={domRef}
      className={`transition-all duration-1000 ease-out w-full ${
        isVisible ? "opacity-100 translate-y-0 scale-100" : "opacity-0 translate-y-12 scale-[0.95]"
      } ${className}`}
    >
      {children}
    </div>
  );
}

const navItems = [
  { id: 'hero', label: 'Inicio' },
  { id: 'tareas', label: 'Gestión de tareas y Calendario' },
  { id: 'pomodoro', label: 'Pomodoro' },
  { id: 'musica', label: 'Música y ambiente' },
  { id: 'temas', label: 'Personalización y Tableros' },
  { id: 'novedades', label: 'Novedades' }
];

const NEWS_INDEX = navItems.length - 1;

const getTargetScroll = (index: number, st: any) => {
  if (index === 0) return 0;
  if (index === NEWS_INDEX) {
    const news = document.getElementById("novedades");
    return news ? news.getBoundingClientRect().top + window.scrollY - 60 : 0;
  }
  if (!st) return 0;
  
  const start = st.start;
  const distance = st.end - st.start;
  
  if (index === 1) return start;
  if (index === 2) return start + distance * 0.25;
  if (index === 3) return start + distance * 0.50;
  if (index === 4) return start + distance * 0.75;
  
  return 0;
};

const SCREENSHOTS = {
  tasks: { src: "/screenshots/tasks.png", alt: "Calendario mensual con las tareas y sus recordatorios", width: 1570, height: 819, sizes: "(min-width: 768px) 750px, 95vw" },
  pomodoro: { src: "/screenshots/pomodoro.png", alt: "Temporizador Pomodoro de una tarea", width: 1064, height: 662, sizes: "(min-width: 768px) 750px, 95vw" },
  audio: { src: "/screenshots/audio.png", alt: "Mezclador de sonidos de ambiente y playlist de Spotify", width: 739, height: 863, sizes: "(min-width: 768px) 750px, 95vw" },
  themes: { src: "/screenshots/themes.png", alt: "Selector de temas de color", width: 669, height: 359, sizes: "(min-width: 768px) 750px, 95vw" },
  shared: { src: "/screenshots/shared.png", alt: "Tablero compartido de solo lectura", width: 1271, height: 638, sizes: "(min-width: 768px) 750px, 95vw" },
}

const featuresData: { title: string; description: string; bullets: string[]; images: (keyof typeof SCREENSHOTS)[]; imageClass: string; imageHoverClass: string }[] = [
  {
    title: "Gestión de tareas y calendario.",
    description: "Apunta lo que tienes que hacer, divídelo en subtareas y ponle fecha. El calendario te enseña el mes o la semana completa, y puedes añadir recordatorios.",
    bullets: ["Vistas Hoy, Kanban y Lista.", "Calendario por mes o por semana."],
    images: ["tasks"],
    imageClass: "scale-100 origin-center",
    imageHoverClass: "group-hover:scale-[1.03]"
  },
  {
    title: "Método Pomodoro integrado.",
    description: "Inicia un Pomodoro o un cronómetro desde cualquier tarea. Tempo guarda el tiempo que le dedicas y te lo enseña en tus estadísticas.",
    bullets: ["Ciclos y descansos a tu medida.", "Tiempo de enfoque por día y por tarea."],
    images: ["pomodoro"],
    imageClass: "scale-100 origin-center",
    imageHoverClass: "group-hover:scale-[1.03]"
  },
  {
    title: "Música y ambiente.",
    description: "Mezcla lluvia, agua, canto de pájaros y chimenea al volumen que quieras, o pega el enlace de tu playlist de Spotify y escúchala sin salir de Tempo.",
    bullets: ["Cuatro sonidos que puedes combinar.", "Tu playlist de Spotify, integrada."],
    images: ["audio"],
    imageClass: "scale-100 origin-center",
    imageHoverClass: "group-hover:scale-[1.03]"
  },
  {
    title: "Personalización y tableros compartidos.",
    description: "Elige entre seis temas de color y ponte un avatar. Si quieres enseñar cómo vas, comparte tu tablero con un enlace: quien lo abra puede verlo, pero no cambiar nada.",
    bullets: ["Seis temas de color.", "Enlace de solo lectura, sin cuenta."],
    images: ["themes", "shared"],
    imageClass: "scale-100 origin-center",
    imageHoverClass: "group-hover:scale-[1.03]"
  }
];

export default function Home() {
  const [activeSlide, setActiveSlide] = useState(0);
  const [activeNavIndex, setActiveNavIndex] = useState(0);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [isHeaderVisible, setIsHeaderVisible] = useState(false);
  
  const pinContainerRef = useRef<HTMLDivElement>(null);
  const scrollTriggerRef = useRef<any>(null);

  useEffect(() => {
    if (typeof window !== "undefined") {
      gsap.registerPlugin(ScrollTrigger);
    }
    
    let ctx = gsap.context(() => {
      ScrollTrigger.matchMedia({
        "(min-width: 768px)": function() {
          const st = ScrollTrigger.create({
            trigger: pinContainerRef.current,
            start: "top top",
            end: "+=300%", // Scroll distance
            pin: true,
            scrub: true,
            onUpdate: (self) => {
              // Map progress (0 to 1) to slide index (0 to 3)
              // Because end is +=300%, we have 4 slides total over the span of 3 viewports.
              // We can use progress * 3 + 0.5 to snap smoothly, or simple boundaries.
              let idx = Math.min(3, Math.floor(self.progress * 4));
              // Small bias to ensure we hit 3 at the very end
              if (self.progress > 0.9) idx = 3; 
              setActiveSlide(idx);
            }
          });
          scrollTriggerRef.current = st;
        }
      });
    }, pinContainerRef);

    const handleScroll = () => {
       const news = document.getElementById("novedades");
       const isInNews = news !== null && news.getBoundingClientRect().top < window.innerHeight / 2;
       const scrollY = window.scrollY;
       const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
       setScrollProgress(maxScroll > 0 ? scrollY / maxScroll : 0);
       setIsHeaderVisible(scrollY > 50);

       if (isInNews) {
          setActiveNavIndex(NEWS_INDEX);
          return;
       }

       const st = scrollTriggerRef.current;
       if (!st) {
          if (scrollY < 500) setActiveNavIndex(0);
          else setActiveNavIndex(1);
          return;
       }

       const start = st.start;
       const end = st.end;
       
       let newIdx = 0;
       if (scrollY < start - 200) newIdx = 0;
       else {
         const p = st.progress;
         if (p < 0.25) newIdx = 1;
         else if (p < 0.50) newIdx = 2;
         else if (p < 0.75) newIdx = 3;
         else newIdx = 4;
       }
       setActiveNavIndex(newIdx);
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    // Initial call after a tiny delay to allow GSAP to calculate start/end
    setTimeout(handleScroll, 100);

    return () => {
      window.removeEventListener("scroll", handleScroll);
      ctx.revert();
    };
  }, []);

  return (
    <SmoothScroll>
      <TempoIntro />
      <div className="min-h-screen theme-midnight relative bg-[#0a0a0a] text-foreground overflow-x-hidden">
      
      {/* Vertical Navigation Indicator */}
      <div className="hidden min-[1440px]:flex fixed left-8 top-1/2 -translate-y-1/2 z-[110] flex-col items-center gap-6 group/nav opacity-50 hover:opacity-100 transition-opacity duration-500 py-4">
        {/* The connecting line (background) */}
        <div className="absolute top-8 bottom-8 left-1/2 -translate-x-1/2 w-[2px] bg-white/10 -z-10" />
        
        {/* The filling line */}
        <div className="absolute top-8 left-1/2 -translate-x-1/2 w-[2px] bg-white/60 -z-10 transition-all duration-100 ease-out" style={{ height: `calc(${scrollProgress} * (100% - 64px))` }} />

        {navItems.map((item, i) => (
          <button
            key={i}
            type="button"
            aria-label={item.label}
            className="relative flex items-center justify-center cursor-pointer w-8 h-8"
            onClick={() => {
              const targetY = getTargetScroll(i, scrollTriggerRef.current);
              window.scrollTo({ top: targetY, behavior: 'smooth' });
            }}
          >
             {/* Tooltip */}
             <div className="absolute left-10 px-3 py-1.5 rounded-md bg-[#121214]/90 backdrop-blur-md border border-white/10 text-white/90 text-sm font-medium whitespace-nowrap opacity-0 group-hover/nav:opacity-100 -translate-x-4 group-hover/nav:translate-x-0 transition-all duration-300 pointer-events-none shadow-lg">
                {item.label}
             </div>
             
             {/* Dot */}
             <div className={`w-3 h-3 rounded-full transition-all duration-500 ${
               activeNavIndex === i 
                 ? 'bg-white scale-[1.3] shadow-[0_0_15px_rgba(255,255,255,1)]' 
                 : (activeNavIndex > i ? 'bg-white/60' : 'bg-white/20 hover:bg-white/50 hover:scale-110')
             }`} />
          </button>
        ))}
      </div>

      {/* Background Gradient */}
      <div 
        className="fixed inset-0 z-0 pointer-events-none transition-colors duration-1000"
        style={{
          background: "linear-gradient(135deg, rgba(var(--theme-bg-start), 0.9) 0%, rgba(var(--theme-bg-end), 1) 100%)",
          backgroundColor: "rgb(var(--theme-bg-end))"
        }}
      />

      <div className="relative z-10 flex flex-col min-h-screen">
        {/* Header / Navbar */}
        <header className={`fixed top-0 left-0 right-0 z-[100] w-full py-4 px-4 sm:px-6 md:px-12 transition-all duration-500 ease-out ${
          isHeaderVisible ? "bg-[#0a0a0a]/60 backdrop-blur-lg border-b border-white/5" : "bg-transparent border-transparent"
        }`}>
          <div className="flex h-14 items-center justify-between max-w-7xl mx-auto w-full">
            <div className="flex items-center gap-2 group cursor-pointer transition-all duration-300">
              <img 
                src="/logo.png" 
                alt="Tempo" 
                width={32} 
                height={32} 
                className="transition-all duration-300 group-hover:scale-110 group-hover:drop-shadow-[0_0_12px_rgba(255,255,255,0.8)]" 
              />
              <span className="max-[359px]:hidden font-bold text-xl tracking-wide text-white transition-all duration-300 drop-shadow-md group-hover:drop-shadow-[0_0_12px_rgba(255,255,255,0.8)]">
                Tempo
              </span>
            </div>
            
            <nav className="flex items-center gap-3 sm:gap-4">
              <a href="#novedades" className="text-sm font-medium text-muted-foreground hover:text-white transition-colors hidden sm:block">
                Novedades
              </a>
              <Link href="/auth/login" className="text-sm font-medium text-muted-foreground hover:text-white transition-colors">
                Iniciar sesión
              </Link>
              <Link href="/auth/sign-up">
                <Button className="rounded-full font-semibold bg-white text-[#18181B] hover:bg-gray-200 transition-all shadow-md px-5">
                  Comenzar
                </Button>
              </Link>
            </nav>
          </div>
        </header>

        <main className="flex-1 flex flex-col items-center w-full mt-14">
          
          {/* Hero Section */}
          <section className="px-4 pt-16 pb-16 md:pt-24 md:pb-24 max-w-7xl mx-auto w-full text-center flex flex-col items-center">
            <div 
              className="space-y-6 max-w-4xl animate-in fade-in slide-in-from-bottom-4 duration-700 flex flex-col items-center"
              style={{ animationDelay: "var(--hero-delay, 0s)", animationFillMode: "both" }}
            >
              <div className="relative mb-4 group cursor-default">
                <div className="absolute inset-0 bg-white/20 blur-xl rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-700"></div>
                <img 
                  src="/logo.png" 
                  alt="Tempo Logo" 
                  className="w-20 h-20 md:w-24 md:h-24 object-contain relative z-10 drop-shadow-[0_0_15px_rgba(255,255,255,0.2)] transition-transform duration-700 hover:scale-110"
                />
              </div>
              <h1 className="text-4xl md:text-6xl font-extrabold tracking-tight text-white text-balance leading-tight drop-shadow-sm">
                Escribe tus tareas como las piensas.
              </h1>
              <p className="text-lg md:text-xl text-muted-foreground leading-relaxed text-balance mx-auto max-w-2xl mt-4">
                Tempo entiende «entregar informe mañana 5pm», te muestra qué toca hoy y te acompaña con calendario, Pomodoro y música cuando quieras concentrarte.
              </p>
              <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-6">
                <Link href="/auth/sign-up" className="w-full sm:w-auto">
                  <Button size="lg" className="w-full sm:w-auto h-12 px-8 rounded-full text-base font-semibold bg-white text-[#18181B] hover:bg-gray-100 transition-all group">
                    Crear cuenta
                    <ArrowRight className="ml-2 h-4 w-4 group-hover:translate-x-1 transition-transform" />
                  </Button>
                </Link>
                <Button asChild size="lg" variant="ghost" className="w-full sm:w-auto h-12 px-6 rounded-full text-base font-medium text-white/80 hover:bg-white/10 hover:text-white">
                  <a href="#novedades">Ver novedades</a>
                </Button>
              </div>
            </div>

            {/* Hero Main Screenshot */}
            <div className="mt-16 w-full max-w-6xl relative animate-in fade-in slide-in-from-bottom-8 duration-700 delay-200 fill-mode-both">
              <style>{`
                @keyframes float-left {
                  0%, 100% { transform: perspective(1000px) rotateY(25deg) rotateX(15deg) rotateZ(-12deg) translateY(0); }
                  50% { transform: perspective(1000px) rotateY(25deg) rotateX(15deg) rotateZ(-12deg) translateY(-25px); }
                }
                @keyframes float-right {
                  0%, 100% { transform: perspective(1000px) rotateY(-25deg) rotateX(15deg) rotateZ(12deg) translateY(0); }
                  50% { transform: perspective(1000px) rotateY(-25deg) rotateX(15deg) rotateZ(12deg) translateY(-30px); }
                }
                .animate-float-left {
                  animation: float-left 6s ease-in-out infinite;
                  transform-style: preserve-3d;
                }
                .animate-float-right {
                  animation: float-right 7s ease-in-out infinite 1s;
                  transform-style: preserve-3d;
                }
              `}</style>
              
              {/* Floating Badge Left */}
              <div className="hidden md:flex absolute -left-8 lg:-left-20 bottom-28 z-20 animate-float-left glass-panel w-20 h-20 md:w-24 md:h-24 rounded-2xl md:rounded-3xl border border-white/20 shadow-[15px_25px_40px_rgba(0,0,0,0.5)] items-center justify-center bg-black/50 backdrop-blur-lg">
                <div className="text-rose-400 drop-shadow-[0_0_15px_rgba(244,63,94,0.6)]">
                  <Timer className="w-10 h-10 md:w-12 md:h-12" />
                </div>
              </div>

              {/* Floating Badge Right */}
              <div className="hidden md:flex absolute -right-8 lg:-right-20 top-24 z-20 animate-float-right glass-panel w-20 h-20 md:w-24 md:h-24 rounded-2xl md:rounded-3xl border border-white/20 shadow-[-15px_25px_40px_rgba(0,0,0,0.5)] items-center justify-center bg-black/50 backdrop-blur-lg">
                 <div className="relative text-emerald-400">
                   <div className="absolute inset-0 bg-emerald-400/50 rounded-full blur-xl animate-pulse"></div>
                   <Music className="w-10 h-10 md:w-12 md:h-12 relative z-10" />
                 </div>
              </div>

              <div 
                className="glass-panel p-2 md:p-4 rounded-2xl md:rounded-[2rem] border border-white/10 shadow-2xl relative z-10"
                style={{ 
                  maskImage: "linear-gradient(to bottom, black 60%, transparent 100%)", 
                  WebkitMaskImage: "linear-gradient(to bottom, black 60%, transparent 100%)" 
                }}
              >
                <div className="bg-[#121214] rounded-xl md:rounded-[1.5rem] border border-white/5 overflow-hidden aspect-[16/10] relative">
                  <Image
                    src="/screenshots/dashboard-hoy.png"
                    alt="Vista Hoy de Tempo, con las tareas atrasadas, las de hoy y las próximas"
                    fill
                    priority
                    sizes="(min-width: 1200px) 1100px, 95vw"
                    className="object-cover object-top"
                  />
                </div>
              </div>
            </div>
          </section>

          {/* Features Sticky Scroll Presentation */}
          <section className="w-full relative bg-[#0a0a0a] z-20">
            {/* Desktop: Sticky Scroll */}
            <div ref={pinContainerRef} className="hidden md:flex h-screen w-full items-center justify-center overflow-hidden">
              <div className="w-full max-w-7xl mx-auto px-12 flex items-center gap-16 relative">
                
                {/* Text Side (Left) */}
                <div className="w-2/5 relative h-[500px] flex items-center">
                  {featuresData.map((feature, i) => (
                    <div 
                      key={i} 
                      className={`group absolute left-0 right-0 flex flex-col justify-center transition-all duration-[800ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
                        activeSlide === i 
                          ? 'opacity-100 translate-y-0 pointer-events-auto' 
                          : (i < activeSlide 
                              ? 'opacity-0 -translate-y-16 pointer-events-none' 
                              : 'opacity-0 translate-y-16 pointer-events-none'
                            )
                      }`}
                    >
                      <h2 className="text-4xl lg:text-5xl font-bold text-white tracking-tight drop-shadow-sm leading-tight mb-6 transition-all duration-500 group-hover:text-transparent group-hover:bg-clip-text group-hover:bg-gradient-to-r group-hover:from-white group-hover:to-gray-500 group-hover:drop-shadow-[0_0_15px_rgba(255,255,255,0.2)]">
                        {feature.title}
                      </h2>
                      <p className="text-xl text-muted-foreground leading-relaxed mb-8 transition-colors duration-500 group-hover:text-gray-300">
                        {feature.description}
                      </p>
                      <ul className="space-y-4">
                        {feature.bullets.map((bullet, idx) => (
                          <li key={idx} className="flex items-center text-lg text-muted-foreground transition-colors duration-500 group-hover:text-gray-300">
                            <CheckCircle2 className="w-6 h-6 mr-4 text-white/70" /> 
                            {bullet}
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>

                {/* Image Side (Right) */}
                <div className="w-3/5 relative h-[600px] flex items-center justify-center">
                  {featuresData.map((feature, i) => (
                    <div 
                      key={i} 
                      className={`absolute inset-0 flex flex-col justify-center transition-all duration-[1000ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
                        activeSlide === i 
                          ? 'opacity-100 scale-100 rotate-0 pointer-events-auto' 
                          : (i < activeSlide 
                              ? 'opacity-0 scale-95 -rotate-2 pointer-events-none' 
                              : 'opacity-0 scale-[1.05] rotate-2 pointer-events-none'
                            )
                      }`}
                    >
                      {feature.images.length === 1 ? (
                        <div className="group glass-panel w-fit mx-auto p-2 rounded-2xl md:rounded-[2rem] border border-white/10 shadow-2xl overflow-hidden relative transition-all duration-500 hover:scale-[1.03] hover:border-white/30 hover:shadow-[0_0_40px_rgba(255,255,255,0.15)]">
                          <Image {...SCREENSHOTS[feature.images[0]]} className={`relative z-10 w-auto h-auto max-w-full max-h-[550px] object-contain rounded-xl md:rounded-[1.5rem] transition-transform duration-700 ${feature.imageClass} ${feature.imageHoverClass}`} />
                        </div>
                      ) : (
                        <div className="flex flex-col gap-6 h-full justify-center">
                          {feature.images.map((img, imgIdx) => (
                            <div key={imgIdx} className="group glass-panel w-fit mx-auto p-2 rounded-2xl border border-white/10 shadow-xl overflow-hidden relative min-h-[150px] flex flex-col justify-center transition-all duration-500 hover:scale-[1.03] hover:border-white/30 hover:shadow-[0_0_40px_rgba(255,255,255,0.15)]">
                              <Image {...SCREENSHOTS[img]} className={`relative z-10 w-auto h-auto max-w-full max-h-[250px] object-contain rounded-xl transition-transform duration-700 ${feature.imageClass} ${feature.imageHoverClass}`} />
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Mobile: Stacked Fallback */}
            <div className="md:hidden w-full px-4 py-16 space-y-24">
              {featuresData.map((feature, i) => (
                <ScrollReveal key={i}>
                  <div className="group flex flex-col gap-8">
                    <div className="space-y-4">
                      <h2 className="text-3xl font-bold text-white tracking-tight leading-tight transition-all duration-500 group-hover:text-transparent group-hover:bg-clip-text group-hover:bg-gradient-to-r group-hover:from-white group-hover:to-gray-500 group-hover:drop-shadow-[0_0_15px_rgba(255,255,255,0.2)]">
                        {feature.title}
                      </h2>
                      <p className="text-lg text-muted-foreground leading-relaxed transition-colors duration-500 group-hover:text-gray-300">
                        {feature.description}
                      </p>
                      <ul className="space-y-3 pt-2">
                        {feature.bullets.map((bullet, idx) => (
                          <li key={idx} className="flex items-center text-muted-foreground transition-colors duration-500 group-hover:text-gray-300">
                            <CheckCircle2 className="w-5 h-5 mr-3 text-white/70" /> 
                            {bullet}
                          </li>
                        ))}
                      </ul>
                    </div>
                    <div className="w-full">
                      {feature.images.length === 1 ? (
                        <div className="group/img glass-panel w-fit mx-auto p-2 rounded-2xl border border-white/10 shadow-xl overflow-hidden relative transition-all duration-500 hover:scale-[1.03] hover:border-white/30 hover:shadow-[0_0_40px_rgba(255,255,255,0.15)]">
                          <Image {...SCREENSHOTS[feature.images[0]]} className={`relative z-10 w-auto h-auto max-w-full max-h-[60vh] object-contain rounded-xl transition-transform duration-700 ${feature.imageClass.replace('group-hover', 'group-hover/img')} ${feature.imageHoverClass.replace('group-hover', 'group-hover/img')}`} />
                        </div>
                      ) : (
                        <div className="flex flex-col gap-6">
                          {feature.images.map((img, imgIdx) => (
                            <div key={imgIdx} className="group/img glass-panel w-fit mx-auto p-2 rounded-2xl border border-white/10 shadow-xl overflow-hidden relative transition-all duration-500 hover:scale-[1.03] hover:border-white/30 hover:shadow-[0_0_40px_rgba(255,255,255,0.15)]">
                              <Image {...SCREENSHOTS[img]} className={`relative z-10 w-auto h-auto max-w-full max-h-[30vh] object-contain rounded-xl transition-transform duration-700 ${feature.imageClass.replace('group-hover', 'group-hover/img')} ${feature.imageHoverClass.replace('group-hover', 'group-hover/img')}`} />
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </ScrollReveal>
              ))}
            </div>
          </section>

          <WhatsNew />
        </main>

        {/* Footer */}
        <footer className="w-full border-t border-white/10 mt-auto py-10 px-6 bg-black/20 backdrop-blur-sm">
          <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center gap-6">
            <div className="flex items-center gap-2 opacity-80 hover:opacity-100 transition-opacity">
              <img src="/logo.png" alt="Tempo" width={24} height={24} className="grayscale hover:grayscale-0 transition-all" />
              <span className="font-semibold text-white">Tempo</span>
            </div>
            
            <p className="text-sm text-muted-foreground text-center md:text-left">
              &copy; 2026 Tempo. Construido por <a href="https://github.com/ItsLouis30" target="_blank" rel="noopener noreferrer" className="text-white hover:underline">ItsLouis30</a>.
            </p>
            
            <div className="flex items-center gap-4">
              <a href="https://github.com/ItsLouis30/Tempo-App" target="_blank" rel="noopener noreferrer" className="text-muted-foreground hover:text-white transition-colors p-2 rounded-full hover:bg-white/10">
                <Github className="h-5 w-5" />
                <span className="sr-only">GitHub</span>
              </a>
            </div>
          </div>
        </footer>
      </div>
    </div>
    </SmoothScroll>
  );
}
