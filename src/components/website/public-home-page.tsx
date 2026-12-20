"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { motion, useInView } from "framer-motion";
import {
  Activity, ArrowRight, Baby, BedDouble, Bone, Brain, CalendarDays,
  ClipboardList, Eye, HeartPulse, Hospital, Menu, Pill,
  Sparkles, Stethoscope, Users, Venus, X, Microscope,
  Ear, Droplets, Smile, Syringe, BarChart3, ChevronLeft, ChevronRight,
  Pause, Play, CircleCheck, HeartHandshake, Phone, Mail, MapPin, CalendarCheck, Clock, Bot
} from "lucide-react";

const heroSlides = [
  {
    eyebrow: "Modern Healthcare Infrastructure",
    title: "A hospital built around better care.",
    description: "Explore a welcoming hospital environment supported by connected clinical teams and coordinated care.",
    image: "https://images.unsplash.com/photo-1586773860418-d37222d8fce3?auto=format&fit=crop&w=1800&q=85",
    alt: "Modern hospital building and healthcare facility",
    position: "center",
  },
  {
    eyebrow: "Experienced Medical Teams",
    title: "People who make a difference.",
    description: "Bring doctors, specialists and care teams together to support every step of the patient journey.",
    image: "https://images.unsplash.com/photo-1559839734-2b71ea197ec2?auto=format&fit=crop&w=1800&q=85",
    alt: "Doctor in a clinical environment",
    position: "center 35%",
  },
  {
    eyebrow: "Advanced Medical Technology",
    title: "Modern equipment. Connected workflows.",
    description: "Showcase the medical technology and equipment that support diagnosis, treatment and patient care.",
    image: "https://images.unsplash.com/photo-1584982751601-97dcc096659c?auto=format&fit=crop&w=1800&q=85",
    alt: "Medical equipment in a healthcare setting",
    position: "center",
  },
];

const specialties = [
  { icon: HeartPulse, title: "Cardiology", desc: "Heart care, cardiac consultation and monitoring." },
  { icon: Brain, title: "Neurology", desc: "Care for brain, spine and nervous system conditions." },
  { icon: Bone, title: "Orthopedics", desc: "Bone, joint, spine and mobility care." },
  { icon: Baby, title: "Pediatrics", desc: "Dedicated healthcare services for children." },
  { icon: Venus, title: "Gynecology", desc: "Women's health and maternity-related care." },
  { icon: Eye, title: "Ophthalmology", desc: "Eye examinations and vision care." },
  { icon: Ear, title: "ENT", desc: "Ear, nose and throat consultation and treatment." },
  { icon: Droplets, title: "Nephrology", desc: "Kidney health consultation and management." },
  { icon: Microscope, title: "Oncology", desc: "Cancer consultation and coordinated care." },
  { icon: Smile, title: "Dermatology", desc: "Skin, hair and nail health services." },
  { icon: Stethoscope, title: "General Medicine", desc: "Primary care, diagnosis and routine treatment." },
  { icon: Syringe, title: "Emergency Care", desc: "Urgent assessment and emergency support." },
];

const stats = [
  { value: 120, suffix: "+", label: "Doctors & Specialists", icon: Stethoscope },
  { value: 25, suffix: "+", label: "Medical Specialties", icon: Hospital },
  { value: 50000, suffix: "+", label: "Patients Served", icon: Users },
  { value: 98, suffix: "%", label: "Patient Satisfaction", icon: HeartPulse },
];

const features = [
  { icon: Users, title: "Patient Management", desc: "Keep patient profiles, visits and medical records organized in one place." },
  { icon: CalendarDays, title: "Appointments & OPD", desc: "Coordinate appointments, registrations and outpatient workflows." },
  { icon: BedDouble, title: "IPD & Bed Management", desc: "Track admissions, bed availability and inpatient activity." },
  { icon: Pill, title: "Pharmacy & Inventory", desc: "Manage medicine stock, purchases, batches and expiry information." },
  { icon: BarChart3, title: "Reports & Analytics", desc: "Understand hospital performance with clear operational insights." },
  { icon: ClipboardList, title: "Billing & Accounts", desc: "Organize invoices, payments and financial records." },
];

// Demo profiles: replace names, credentials, departments and portraits with verified hospital data.
const doctors = [
  { name: "Dr. Ananya Raman", role: "Consultant Cardiologist", experience: "12+ years experience", image: "https://images.unsplash.com/photo-1559839734-2b71ea197ec2?auto=format&fit=crop&w=900&q=85", tag: "Cardiology" },
  { name: "Dr. Arjun Mehta", role: "Neurology Specialist", experience: "10+ years experience", image: "https://images.unsplash.com/photo-1612349317150-e413f6a5b16d?auto=format&fit=crop&w=900&q=85", tag: "Neurology" },
  { name: "Dr. Priya Nair", role: "Obstetrician & Gynecologist", experience: "9+ years experience", image: "https://images.unsplash.com/photo-1594824476967-48c8b964273f?auto=format&fit=crop&w=900&q=85", tag: "Women's Health" },
  { name: "Dr. Karthik Iyer", role: "Orthopedic Consultant", experience: "14+ years experience", image: "https://images.unsplash.com/photo-1622253692010-333f2da6031d?auto=format&fit=crop&w=900&q=85", tag: "Orthopedics" },
];
const patientStories = [
  { name: "Meera S.", detail: "Patient experience – sample", text: "The care journey should feel clear, respectful and supportive at every step.", image: "https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=300&q=85" },
  { name: "Rahul K.", detail: "Patient experience – sample", text: "Good communication helps patients and families feel more confident about their care.", image: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=300&q=85" },
  { name: "Lakshmi R.", detail: "Patient experience – sample", text: "A welcoming team and clear appointment information can make visits easier.", image: "https://images.unsplash.com/photo-1551836022-d5d88e9218df?auto=format&fit=crop&w=300&q=85" },
];


const scrollReveal = {
  hidden: { opacity: 0, y: 36 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.65, ease: "easeOut" } },
};

const staggerReveal = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.12 } },
};

const cardReveal = {
  hidden: { opacity: 0, y: 28, scale: 0.97 },
  visible: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.5, ease: "easeOut" } },
};

function AnimatedCounter({ value, suffix = "" }: { value: number; suffix?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const visible = useInView(ref, { once: true, margin: "-60px" });
  const [count, setCount] = useState(0);
  useEffect(() => {
    if (!visible) return;
    let frame = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const progress = Math.min((now - start) / 1500, 1);
      setCount(Math.round(value * (1 - Math.pow(1 - progress, 3))));
      if (progress < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [visible, value]);
  return <span ref={ref}>{count.toLocaleString("en-IN")}{suffix}</span>;
}

export default function PublicHomePage() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [activeSlide, setActiveSlide] = useState(0);
  const [paused, setPaused] = useState(false);
  const [bookingSubmitted, setBookingSubmitted] = useState(false);
  const [doctorStart, setDoctorStart] = useState(0);
  const [storyIndex, setStoryIndex] = useState(0);

  useEffect(() => {
    if (paused) return;
    const timer = window.setInterval(() => setActiveSlide((current) => (current + 1) % heroSlides.length), 5500);
    return () => window.clearInterval(timer);
  }, [paused]);
  useEffect(() => {
    const timer = window.setInterval(() => setDoctorStart((value) => (value + 1) % doctors.length), 5200);
    return () => window.clearInterval(timer);
  }, []);
  useEffect(() => {
    const timer = window.setInterval(() => setStoryIndex((value) => (value + 1) % patientStories.length), 6500);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    const previous = document.documentElement.style.scrollBehavior;
    document.documentElement.style.scrollBehavior = "smooth";
    return () => { document.documentElement.style.scrollBehavior = previous; };
  }, []);

  const previousSlide = () => setActiveSlide((current) => (current - 1 + heroSlides.length) % heroSlides.length);
  const nextSlide = () => setActiveSlide((current) => (current + 1) % heroSlides.length);

  return (
    <main className="min-h-screen overflow-hidden bg-white text-slate-900">
      <header className="sticky top-0 z-50 border-b border-slate-100 bg-white/90 backdrop-blur-xl">
        <div className="mx-auto flex h-20 max-w-7xl items-center justify-between px-5 sm:px-8">
          <Link href="/" className="flex items-center gap-3" aria-label="PharmaOS home">
            <span className="grid h-11 w-11 place-items-center rounded-2xl bg-emerald-700 text-white shadow-lg shadow-emerald-900/15"><HeartPulse size={24} /></span>
            <span><span className="block text-xl font-extrabold tracking-tight">Pharma<span className="text-emerald-700">OS</span></span><span className="block text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-400">Hospital Management</span></span>
          </Link>
          <nav className="hidden items-center gap-7 md:flex">
            <a href="#doctors" className="text-sm font-medium text-slate-600 hover:text-emerald-700">Doctors</a>
            <a href="#patient-stories" className="text-sm font-medium text-slate-600 hover:text-emerald-700">Patients</a>
            <a href="#specialties" className="text-sm font-medium text-slate-600 hover:text-emerald-700">Specialties</a>
            <a href="#statistics" className="text-sm font-medium text-slate-600 hover:text-emerald-700">Our Impact</a>
            <a href="#features" className="text-sm font-medium text-slate-600 hover:text-emerald-700">Features</a>
            <a href="#about" className="text-sm font-medium text-slate-600 hover:text-emerald-700">About</a>
            <a href="#appointment" className="text-sm font-medium text-slate-600 hover:text-emerald-700">Appointment</a>
            <a href="#contact" className="text-sm font-medium text-slate-600 hover:text-emerald-700">Contact</a>
          </nav>
          <div className="hidden items-center gap-3 md:flex">
            <Link href="/login" className="rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 hover:text-emerald-700">Login</Link>
            <Link href="/register" className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-emerald-900/15 transition hover:-translate-y-0.5 hover:bg-emerald-800">Get Started <ArrowRight size={16} /></Link>
          </div>
          <button onClick={() => setMenuOpen(!menuOpen)} className="grid h-10 w-10 place-items-center rounded-xl border border-slate-200 md:hidden" aria-label="Toggle navigation">{menuOpen ? <X size={20} /> : <Menu size={20} />}</button>
        </div>
        {menuOpen && <div className="border-t border-slate-100 bg-white px-5 py-5 md:hidden"><div className="flex flex-col gap-4">
          {["doctors", "patient-stories", "specialties", "statistics", "features", "about", "appointment", "contact"].map(id => <a key={id} onClick={() => setMenuOpen(false)} href={`#${id}`} className="text-sm font-medium capitalize text-slate-600">{id === "statistics" ? "Our Impact" : id === "appointment" ? "Appointment" : id === "contact" ? "Contact" : id}</a>)}
          <div className="flex gap-3 pt-2"><Link onClick={() => setMenuOpen(false)} href="/login" className="flex-1 rounded-xl border border-slate-200 px-4 py-3 text-center text-sm font-semibold">Login</Link><Link onClick={() => setMenuOpen(false)} href="/register" className="flex-1 rounded-xl bg-emerald-700 px-4 py-3 text-center text-sm font-semibold text-white">Register</Link></div>
        </div></div>}
      </header>

      {/* Hero image carousel */}
      <section className="relative isolate min-h-[610px] bg-slate-950 sm:min-h-[680px]">
        {heroSlides.map((slide, index) => (
          <div key={slide.title} aria-hidden={index !== activeSlide} className={`absolute inset-0 transition-opacity duration-1000 ${index === activeSlide ? "opacity-100" : "pointer-events-none opacity-0"}`}>
            <img src={slide.image} alt={slide.alt} className={`h-full w-full object-cover ${index === activeSlide ? "hero-image-kenburns" : ""}`} style={{ objectPosition: slide.position }} />
          </div>
        ))}
        <div className="absolute inset-0 bg-gradient-to-r from-slate-950/90 via-slate-950/65 to-slate-950/20" />
        <div className="hero-ambient hero-ambient-a pointer-events-none absolute -right-24 -top-24 h-[28rem] w-[28rem] rounded-full bg-emerald-400/20 blur-[100px]" />
        <div className="hero-ambient hero-ambient-b pointer-events-none absolute bottom-0 right-[25%] h-72 w-72 rounded-full bg-cyan-400/10 blur-[90px]" />
        <div className="hero-particles pointer-events-none absolute inset-0" aria-hidden="true"><span /><span /><span /><span /><span /><span /><span /><span /></div>

        <div className="relative mx-auto flex min-h-[610px] max-w-7xl items-center px-5 py-24 sm:min-h-[680px] sm:px-8">
          <div className="max-w-2xl text-white">
            <motion.div key={`eyebrow-${activeSlide}`} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .45 }} className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-4 py-2 text-xs font-bold uppercase tracking-[0.15em] text-emerald-200 backdrop-blur">
              <Sparkles size={14} />{heroSlides[activeSlide].eyebrow}
            </motion.div>
            <motion.h1 key={`title-${activeSlide}`} initial={{ opacity: 0, y: 22 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .55, delay: .08 }} className="mt-7 text-4xl font-black leading-[1.08] tracking-tight sm:text-5xl lg:text-6xl">
              {heroSlides[activeSlide].title}
            </motion.h1>
            <motion.p key={`desc-${activeSlide}`} initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .55, delay: .16 }} className="mt-6 max-w-xl text-base leading-8 text-slate-200 sm:text-lg">
              {heroSlides[activeSlide].description}
            </motion.p>
            <div className="mt-9 flex flex-col gap-3 sm:flex-row">
              <a href="#appointment" className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-7 py-4 text-sm font-bold text-white shadow-xl transition hover:-translate-y-1 hover:bg-emerald-500">Book an Appointment <CalendarDays size={17} /></a>
              <a href="#doctors" className="inline-flex items-center justify-center rounded-xl border border-white/30 bg-white/10 px-7 py-4 text-sm font-bold text-white backdrop-blur transition hover:bg-white/20">Meet Our Doctors</a>
            </div>
          </div>
          <motion.div initial={{ opacity: 0, x: 45, y: 15 }} animate={{ opacity: 1, x: 0, y: 0 }} transition={{ duration: .8, delay: .35 }} className="hero-floating-card absolute bottom-24 right-8 hidden w-[270px] rounded-3xl border border-white/20 bg-white/10 p-5 text-white shadow-2xl backdrop-blur-xl lg:block">
            <div className="flex items-center justify-between"><span className="text-[10px] font-bold uppercase tracking-[.2em] text-emerald-200">Connected healthcare</span><span className="h-2 w-2 animate-pulse rounded-full bg-emerald-300" /></div>
            <div className="mt-5 flex items-center gap-3"><span className="grid h-12 w-12 place-items-center rounded-2xl bg-emerald-400/15 text-emerald-200"><HeartPulse size={25} /></span><div><p className="font-bold">Care, connected.</p><p className="mt-1 text-xs text-slate-200">People • Services • Technology</p></div></div>
            <div className="mt-5 flex items-center gap-1.5">{[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((v) => <span key={v} className="hero-equalizer h-7 flex-1 rounded-full bg-emerald-300/80" style={{ animationDelay: `${v * 0.09}s` }} />)}</div>
            <p className="mt-3 text-[10px] text-slate-300">A coordinated experience for patients and care teams</p>
          </motion.div>
        </div>
        <div className="absolute bottom-7 left-0 right-0 mx-auto flex max-w-7xl items-center justify-between px-5 sm:px-8">
          <div className="flex items-center gap-2">{heroSlides.map((slide, index) => <button key={slide.title} onClick={() => setActiveSlide(index)} aria-label={`Show slide ${index + 1}`} aria-current={index === activeSlide} className={`h-1.5 rounded-full transition-all ${index === activeSlide ? "w-10 bg-emerald-400" : "w-5 bg-white/50 hover:bg-white"}`} />)}</div>
          <div className="flex items-center gap-2">
            <button onClick={() => setPaused(!paused)} aria-label={paused ? "Play carousel" : "Pause carousel"} className="grid h-10 w-10 place-items-center rounded-full border border-white/30 bg-black/20 text-white backdrop-blur hover:bg-white/20">{paused ? <Play size={16} /> : <Pause size={16} />}</button>
            <button onClick={previousSlide} aria-label="Previous slide" className="grid h-10 w-10 place-items-center rounded-full border border-white/30 bg-black/20 text-white backdrop-blur hover:bg-white/20"><ChevronLeft size={19} /></button>
            <button onClick={nextSlide} aria-label="Next slide" className="grid h-10 w-10 place-items-center rounded-full border border-white/30 bg-black/20 text-white backdrop-blur hover:bg-white/20"><ChevronRight size={19} /></button>
          </div>
        </div>
      </section>

      <div className="care-ticker overflow-hidden border-y border-emerald-100 bg-white py-4">
        <div className="care-ticker-track flex min-w-max items-center gap-12">
          {[0, 1].map((copy) => <div key={copy} className="flex items-center gap-12 px-6">
            {["Patient-first care", "Connected clinical teams", "Smarter hospital workflows", "Modern healthcare technology", "Care with compassion", "Appointments made simpler"].map((label, i) => <span key={`${copy}-${label}`} className="flex items-center gap-3 text-xs font-extrabold uppercase tracking-[.16em] text-slate-500"><span className="h-2 w-2 rounded-full bg-emerald-500 shadow-[0_0_0_5px_rgba(16,185,129,.12)]" />{label}</span>)}
          </div>)}
        </div>
      </div>

      <section id="statistics" className="scroll-mt-24 border-b border-emerald-900/10 bg-emerald-800 py-14 text-white">
        <div className="mx-auto max-w-7xl px-5 sm:px-8"><div className="mb-9 text-center"><p className="text-xs font-bold uppercase tracking-[0.2em] text-emerald-200">Our impact</p><h2 className="mt-3 text-3xl font-extrabold sm:text-4xl">Care powered by people and expertise</h2><p className="mt-3 text-sm text-emerald-100">Replace these sample figures with your hospital&apos;s verified statistics.</p></div>
          <motion.div variants={staggerReveal} initial="hidden" whileInView="visible" viewport={{ once: true, amount: 0.2 }} className="grid grid-cols-2 gap-7 md:grid-cols-4">{stats.map((stat) => <motion.div variants={cardReveal} key={stat.label} className="text-center"><stat.icon className="mx-auto mb-3 text-emerald-200" size={25} /><p className="text-3xl font-black tracking-tight sm:text-4xl"><AnimatedCounter value={stat.value} suffix={stat.suffix} /></p><p className="mt-2 text-xs font-medium text-emerald-100 sm:text-sm">{stat.label}</p></motion.div>)}</motion.div>
        </div>
      </section>


      {/* Trust and clinical care highlights */}
      <section className="relative overflow-hidden bg-white py-20 sm:py-24">
        <div className="pointer-events-none absolute -right-24 top-10 h-72 w-72 rounded-full bg-emerald-100/70 blur-3xl" />
        <div className="relative mx-auto grid max-w-7xl gap-12 px-5 sm:px-8 lg:grid-cols-[1fr_1fr] lg:items-center">
          <motion.div initial={{ opacity: 0, x: -28 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true, amount: .2 }} transition={{ duration: .7 }}>
            <p className="text-xs font-bold uppercase tracking-[.2em] text-emerald-700">Care you can feel confident about</p>
            <h2 className="mt-4 text-3xl font-extrabold leading-tight tracking-tight text-slate-950 sm:text-4xl">Your health deserves attention, clarity and compassion.</h2>
            <p className="mt-5 leading-8 text-slate-600">From your first appointment to follow-up care, our goal is to make every step easier to understand. Explore services, learn about care teams and find the information you need before visiting.</p>
            <div className="mt-7 space-y-3">
              {["Clear information about services and specialties", "Coordinated appointments and patient support", "A welcoming approach to every patient and family"].map(t => <div key={t} className="flex items-start gap-3 text-sm text-slate-700"><CircleCheck className="mt-0.5 shrink-0 text-emerald-600" size={18} />{t}</div>)}
            </div>
            <Link href="/register" className="mt-8 inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-6 py-3.5 text-sm font-bold text-white hover:bg-emerald-800">Get Started <ArrowRight size={16} /></Link>
          </motion.div>
          <motion.div initial={{ opacity: 0, scale: .94 }} whileInView={{ opacity: 1, scale: 1 }} viewport={{ once: true, amount: .2 }} transition={{ duration: .7 }} className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-3xl bg-slate-950 p-6 text-white sm:col-span-2">
              <div className="flex items-center justify-between"><div><p className="text-xs font-semibold uppercase tracking-widest text-emerald-300">Heart rhythm visual</p><h3 className="mt-2 text-xl font-bold">Every heartbeat matters</h3></div><HeartPulse className="text-emerald-300" size={30} /></div>
              <svg viewBox="0 0 600 120" className="mt-5 w-full overflow-visible" role="img" aria-label="Decorative animated heartbeat waveform">
                <path d="M0 62 H115 L140 62 L158 40 L178 91 L205 15 L230 104 L253 62 H360 L385 62 L402 43 L420 83 L442 30 L462 62 H600" fill="none" stroke="rgba(52,211,153,.2)" strokeWidth="8" strokeLinecap="round" />
                <path className="pharma-heartbeat-line" d="M0 62 H115 L140 62 L158 40 L178 91 L205 15 L230 104 L253 62 H360 L385 62 L402 43 L420 83 L442 30 L462 62 H600" fill="none" stroke="#34d399" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              <p className="mt-2 text-xs text-slate-400">Decorative medical illustration — not a live patient monitor.</p>
            </div>
            <div className="rounded-3xl border border-slate-200 bg-emerald-50 p-6">
              <Brain className="text-emerald-700" size={28} /><h3 className="mt-4 font-bold text-slate-900">Connected expertise</h3><p className="mt-2 text-sm leading-6 text-slate-600">Explore how clinical teams and specialties work together.</p>
              <div className="neural-network mt-5" aria-label="Decorative animated neural network"><span /><span /><span /><span /><span /><i /><i /><i /><i /></div>
            </div>
            <div className="rounded-3xl border border-slate-200 bg-sky-50 p-6">
              <Activity className="text-sky-700" size={28} /><h3 className="mt-4 font-bold text-slate-900">Health awareness</h3><p className="mt-2 text-sm leading-6 text-slate-600">Learn about preventive care and when to seek professional advice.</p>
              <div className="mt-5 rounded-2xl bg-white p-3"><div className="flex items-center justify-between text-xs font-semibold text-slate-500"><span>Blood pressure guide</span><span className="text-sky-700">Learn more</span></div><div className="mt-3 flex h-3 overflow-hidden rounded-full"><span className="w-1/3 bg-emerald-400" /><span className="w-1/3 bg-amber-400" /><span className="w-1/3 bg-rose-400" /></div><p className="mt-2 text-[10px] text-slate-400">Illustrative guide only. Individual readings need clinical interpretation.</p></div>
            </div>
          </motion.div>
        </div>
      </section>

      <section className="bg-slate-50 py-20">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <motion.div initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-bold uppercase tracking-[.2em] text-emerald-700">Your care journey</p>
            <h2 className="mt-4 text-3xl font-extrabold tracking-tight text-slate-950 sm:text-4xl">A smoother experience, step by step.</h2>
            <p className="mt-4 leading-7 text-slate-500">Know what to expect before you arrive and stay informed throughout your visit.</p>
          </motion.div>
          <div className="mt-12 grid gap-5 md:grid-cols-4">
            {[{ n: "01", icon: CalendarDays, title: "Book an appointment", desc: "Find the right department and plan your visit." }, { n: "02", icon: Users, title: "Meet your care team", desc: "Understand the specialists involved in your care." }, { n: "03", icon: Stethoscope, title: "Consult and care", desc: "Discuss your concerns with qualified professionals." }, { n: "04", icon: HeartHandshake, title: "Follow-up support", desc: "Get guidance on next steps and follow-up visits." }].map((x, i) => <motion.div key={x.n} initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: .2 }} transition={{ delay: i * .1 }} className="relative rounded-2xl border border-slate-200 bg-white p-6"><span className="text-xs font-black tracking-widest text-emerald-700">{x.n}</span><x.icon className="mt-5 text-emerald-700" size={27} /><h3 className="mt-4 font-bold text-slate-900">{x.title}</h3><p className="mt-2 text-sm leading-6 text-slate-500">{x.desc}</p></motion.div>)}
          </div>
        </div>
      </section>

      <style jsx global>{`
        html { scroll-behavior: smooth; }
        .pharma-heartbeat-line { stroke-dasharray: 900; stroke-dashoffset: 900; animation: pharma-ecg 3.2s linear infinite; }
        @keyframes pharma-ecg { 0% { stroke-dashoffset: 900; } 75%,100% { stroke-dashoffset: 0; } }
        .neural-network { height: 74px; position: relative; overflow: hidden; }
        .neural-network span { position:absolute; width:11px; height:11px; border-radius:50%; background:#059669; box-shadow:0 0 0 5px #d1fae5; animation: pharma-pulse 1.8s ease-in-out infinite; }
        .neural-network span:nth-child(1){left:7%;top:28%}.neural-network span:nth-child(2){left:31%;top:7%;animation-delay:.25s}.neural-network span:nth-child(3){left:53%;top:52%;animation-delay:.5s}.neural-network span:nth-child(4){left:76%;top:15%;animation-delay:.75s}.neural-network span:nth-child(5){left:91%;top:62%;animation-delay:1s}
        .neural-network i { position:absolute; height:2px; width:29%; background:linear-gradient(90deg,#a7f3d0,#059669); transform-origin:left; top:36%; left:12%; opacity:.8; }
        .neural-network i:nth-of-type(2){left:36%;top:20%;transform:rotate(45deg)}.neural-network i:nth-of-type(3){left:58%;top:56%;transform:rotate(-35deg)}.neural-network i:nth-of-type(4){left:80%;top:24%;transform:rotate(55deg)}
        @keyframes pharma-pulse { 50% { transform:scale(1.35); box-shadow:0 0 0 9px rgba(209,250,229,.35); } }
        @media (prefers-reduced-motion: reduce) { .pharma-heartbeat-line,.neural-network span { animation:none !important; } html { scroll-behavior:auto; } }
        .medical-bg-grid{background-image:linear-gradient(rgba(148,163,184,.08) 1px,transparent 1px),linear-gradient(90deg,rgba(148,163,184,.08) 1px,transparent 1px);background-size:42px 42px;mask-image:linear-gradient(to bottom,black,transparent)}
        .medical-orb{animation:orb-drift 12s ease-in-out infinite alternate}
        .medical-orb-two{animation-delay:-5s}
        .medical-glass{border:1px solid rgba(148,163,184,.2);background:linear-gradient(145deg,rgba(30,41,59,.92),rgba(15,23,42,.78));box-shadow:0 20px 60px rgba(0,0,0,.18)}
        .brain-stage,.heart-stage,.mother-stage,.ai-stage{height:190px;position:relative;display:grid;place-items:center;overflow:hidden;border-radius:22px;background:radial-gradient(circle,rgba(16,185,129,.16),rgba(15,23,42,.15) 65%)}
        .brain-core{z-index:2;color:#6ee7b7;filter:drop-shadow(0 0 18px rgba(52,211,153,.5));animation:brain-rotate 9s linear infinite}
        .brain-orbit,.ai-orbit{position:absolute;border:1px solid rgba(110,231,183,.42);border-radius:50%;width:142px;height:142px;animation:orbit-spin 8s linear infinite}
        .brain-orbit-a{transform:rotateX(68deg) rotateZ(20deg)}
        .brain-orbit-b{width:170px;height:170px;border-color:rgba(34,211,238,.3);transform:rotateY(68deg);animation-duration:12s;animation-direction:reverse}
        .brain-particle,.ai-node{position:absolute;width:8px;height:8px;border-radius:50%;background:#6ee7b7;box-shadow:0 0 15px #34d399;animation:node-pulse 2s ease-in-out infinite}
        .particle-a{top:24%;left:27%}.particle-b{right:22%;top:37%;animation-delay:.6s}.particle-c{bottom:20%;left:53%;animation-delay:1.1s}
        .heart-rings{position:absolute;width:128px;height:128px;border:1px solid rgba(251,113,133,.55);border-radius:50%;animation:heart-ripple 2.2s ease-out infinite}
        .heart-icon{color:#fb7185;filter:drop-shadow(0 0 18px rgba(251,113,133,.6));animation:heart-beat 1.15s ease-in-out infinite}
        .heart-wave{position:absolute;bottom:12px;width:85%;opacity:.9}.heart-wave svg{width:100%;fill:none;stroke:#fb7185;stroke-width:2.5;stroke-linecap:round;stroke-linejoin:round;stroke-dasharray:360;stroke-dashoffset:360;animation:wave-draw 2.5s linear infinite}
        .mother-halo{position:absolute;width:145px;height:145px;border-radius:50%;background:radial-gradient(circle,rgba(244,114,182,.28),transparent 70%);animation:halo-breathe 3.5s ease-in-out infinite}
        .mother-silhouette{z-index:1;color:#f9a8d4;filter:drop-shadow(0 0 18px rgba(244,114,182,.35));animation:mother-float 3.5s ease-in-out infinite}
        .baby-bubble{position:absolute;right:22%;bottom:22%;display:grid;place-items:center;width:65px;height:65px;border-radius:50%;color:#fbcfe8;background:rgba(236,72,153,.16);border:1px solid rgba(249,168,212,.5);animation:baby-float 2.8s ease-in-out infinite}
        .mother-star{position:absolute;color:#f9a8d4;font-size:23px;animation:star-twinkle 2s ease-in-out infinite}.star-one{left:20%;top:25%}.star-two{right:18%;top:20%;animation-delay:.9s}
        .ai-core{z-index:2;position:relative;display:grid;place-items:center;width:105px;height:105px;border-radius:30px;color:#a5f3fc;background:linear-gradient(145deg,rgba(8,145,178,.35),rgba(15,23,42,.8));border:1px solid rgba(103,232,249,.6);box-shadow:0 0 45px rgba(34,211,238,.22);animation:ai-float 3s ease-in-out infinite}
        .ai-core span{position:absolute;right:-9px;top:-9px;border-radius:8px;background:#0891b2;color:white;font-size:10px;font-weight:900;padding:4px 7px}
        .ai-orbit{width:145px;height:145px;border-color:rgba(103,232,249,.45);animation-duration:7s}.ai-orbit-two{width:178px;height:178px;border-color:rgba(167,139,250,.35);animation-duration:11s;animation-direction:reverse}
        .node-one{top:18%;left:25%;background:#67e8f9}.node-two{right:18%;top:55%;background:#a78bfa;animation-delay:.7s}.node-three{bottom:15%;left:38%;background:#6ee7b7;animation-delay:1.2s}
        @keyframes brain-rotate{0%{transform:rotateY(0) rotateZ(-5deg)}50%{transform:rotateY(180deg) rotateZ(5deg)}100%{transform:rotateY(360deg) rotateZ(-5deg)}}
        @keyframes orbit-spin{to{transform:rotate(360deg) rotateX(68deg)}}
        @keyframes node-pulse{0%,100%{transform:scale(.65);opacity:.55}50%{transform:scale(1.5);opacity:1}}
        @keyframes heart-beat{0%,100%{transform:scale(1)}12%{transform:scale(1.12)}24%{transform:scale(.98)}36%{transform:scale(1.16)}50%{transform:scale(1)}}
        @keyframes heart-ripple{0%{transform:scale(.65);opacity:.8}100%{transform:scale(1.45);opacity:0}}
        @keyframes wave-draw{to{stroke-dashoffset:0}}
        @keyframes halo-breathe{0%,100%{transform:scale(.85);opacity:.55}50%{transform:scale(1.15);opacity:1}}
        @keyframes mother-float{0%,100%{transform:translateY(4px)}50%{transform:translateY(-7px)}}
        @keyframes baby-float{0%,100%{transform:translateY(2px) scale(.96)}50%{transform:translateY(-7px) scale(1.04)}}
        @keyframes star-twinkle{0%,100%{opacity:.35;transform:scale(.8) rotate(0)}50%{opacity:1;transform:scale(1.2) rotate(25deg)}}
        @keyframes ai-float{0%,100%{transform:translateY(0) rotate(-2deg)}50%{transform:translateY(-8px) rotate(2deg)}}
        @keyframes orb-drift{from{transform:translate3d(0,0,0)}to{transform:translate3d(35px,-25px,0)}}
        @media(prefers-reduced-motion:reduce){.medical-orb,.brain-core,.brain-orbit,.brain-particle,.heart-rings,.heart-icon,.heart-wave svg,.mother-halo,.mother-silhouette,.baby-bubble,.mother-star,.ai-core,.ai-orbit,.ai-node{animation:none!important}.medical-glass{scroll-behavior:auto}}
      
        .hero-image-kenburns{animation:hero-kenburns 8s ease-in-out both}
        .hero-ambient{animation:hero-ambient-drift 13s ease-in-out infinite alternate}
        .hero-ambient-b{animation-delay:-6s}
        .hero-particles span{position:absolute;width:5px;height:5px;border-radius:50%;background:rgba(167,243,208,.75);box-shadow:0 0 18px rgba(110,231,183,.8);animation:hero-particle-float 7s ease-in-out infinite}
        .hero-particles span:nth-child(1){left:12%;top:22%;animation-delay:-1s}.hero-particles span:nth-child(2){left:38%;top:18%;animation-delay:-4s}.hero-particles span:nth-child(3){left:62%;top:30%;animation-delay:-2s}.hero-particles span:nth-child(4){left:82%;top:17%;animation-delay:-5s}.hero-particles span:nth-child(5){left:24%;top:72%;animation-delay:-3s}.hero-particles span:nth-child(6){left:55%;top:78%;animation-delay:-6s}.hero-particles span:nth-child(7){left:73%;top:62%;animation-delay:-2.5s}.hero-particles span:nth-child(8){left:92%;top:77%;animation-delay:-4.5s}
        .hero-floating-card{animation:hero-card-float 5s ease-in-out infinite}
        .hero-equalizer{transform-origin:bottom;animation:equalizer 1.1s ease-in-out infinite alternate}
        .care-ticker-track{animation:care-marquee 34s linear infinite}
        .care-ticker:hover .care-ticker-track{animation-play-state:paused}
        .medical-glass,.group.rounded-2xl,.group.overflow-hidden{transition:transform .45s cubic-bezier(.2,.8,.2,1),box-shadow .45s ease,border-color .45s ease}
        @keyframes hero-kenburns{from{transform:scale(1.02)}to{transform:scale(1.12)}}
        @keyframes hero-ambient-drift{0%{transform:translate3d(0,0,0) scale(.9)}100%{transform:translate3d(-30px,24px,0) scale(1.12)}}
        @keyframes hero-particle-float{0%,100%{transform:translate3d(0,0,0);opacity:.25}50%{transform:translate3d(10px,-22px,0);opacity:1}}
        @keyframes hero-card-float{0%,100%{transform:translateY(0)}50%{transform:translateY(-11px)}}
        @keyframes equalizer{0%{transform:scaleY(.25);opacity:.45}100%{transform:scaleY(1);opacity:1}}
        @keyframes care-marquee{from{transform:translateX(0)}to{transform:translateX(-50%)}}
        @media(prefers-reduced-motion:reduce){.hero-image-kenburns,.hero-ambient,.hero-particles span,.hero-floating-card,.hero-equalizer,.care-ticker-track{animation:none!important}}
`}</style>


      {/* Animated medical technology showcase */}
      <section className="relative overflow-hidden bg-slate-950 py-24 text-white">
        <div className="medical-bg-grid pointer-events-none absolute inset-0 opacity-40" />
        <div className="medical-orb medical-orb-one pointer-events-none absolute -left-24 top-10 h-72 w-72 rounded-full bg-emerald-500/20 blur-3xl" />
        <div className="medical-orb medical-orb-two pointer-events-none absolute -right-20 bottom-0 h-80 w-80 rounded-full bg-cyan-500/20 blur-3xl" />
        <div className="relative mx-auto max-w-7xl px-5 sm:px-8">
          <motion.div initial={{ opacity: 0, y: 25 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="mx-auto max-w-3xl text-center">
            <p className="text-xs font-bold uppercase tracking-[.22em] text-emerald-300">Healthcare meets intelligent technology</p>
            <h2 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-5xl">A living world of medical innovation.</h2>
            <p className="mt-5 leading-8 text-slate-300">Explore animated medical visuals and the role of connected technology in modern healthcare. These illustrations are for education and design only.</p>
          </motion.div>
          <div className="mt-14 grid gap-5 md:grid-cols-2 xl:grid-cols-4">
            <motion.article initial={{ opacity: 0, y: 35 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} whileHover={{ y: -7 }} className="medical-glass rounded-3xl p-6">
              <div className="brain-stage"><div className="brain-orbit brain-orbit-a" /><div className="brain-orbit brain-orbit-b" /><div className="brain-core"><Brain size={62} /></div><span className="brain-particle particle-a" /><span className="brain-particle particle-b" /><span className="brain-particle particle-c" /></div>
              <p className="mt-5 text-xs font-bold uppercase tracking-widest text-emerald-300">Neuro technology</p><h3 className="mt-2 text-xl font-bold">Brain & neural network</h3><p className="mt-2 text-sm leading-6 text-slate-300">A rotating brain-inspired visual with pulsing neural connections.</p>
            </motion.article>
            <motion.article initial={{ opacity: 0, y: 35 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: .08 }} whileHover={{ y: -7 }} className="medical-glass rounded-3xl p-6">
              <div className="heart-stage"><div className="heart-rings" /><HeartPulse className="heart-icon" size={76} /><div className="heart-wave"><svg viewBox="0 0 300 70" aria-hidden="true"><path d="M0 36 H55 L70 36 L84 16 L100 57 L119 5 L137 60 L154 36 H205 L220 36 L233 20 L246 49 L260 36 H300" /></svg></div></div>
              <p className="mt-5 text-xs font-bold uppercase tracking-widest text-rose-300">Cardiac awareness</p><h3 className="mt-2 text-xl font-bold">Heartbeat animation</h3><p className="mt-2 text-sm leading-6 text-slate-300">A decorative pulse animation — not a real ECG or patient monitor.</p>
            </motion.article>
            <motion.article initial={{ opacity: 0, y: 35 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: .16 }} whileHover={{ y: -7 }} className="medical-glass rounded-3xl p-6">
              <div className="mother-stage"><div className="mother-halo" /><div className="mother-silhouette"><Venus size={76} /></div><div className="baby-bubble"><Baby size={36} /></div><span className="mother-star star-one">✦</span><span className="mother-star star-two">✧</span></div>
              <p className="mt-5 text-xs font-bold uppercase tracking-widest text-pink-300">Women's & maternity care</p><h3 className="mt-2 text-xl font-bold">Mother & baby</h3><p className="mt-2 text-sm leading-6 text-slate-300">A gentle maternity-themed illustration celebrating care for mothers and babies.</p>
            </motion.article>
            <motion.article initial={{ opacity: 0, y: 35 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: .24 }} whileHover={{ y: -7 }} className="medical-glass rounded-3xl p-6">
              <div className="ai-stage"><div className="ai-orbit ai-orbit-one" /><div className="ai-orbit ai-orbit-two" /><div className="ai-core"><Bot size={58} /><span>AI</span></div><span className="ai-node node-one" /><span className="ai-node node-two" /><span className="ai-node node-three" /></div>
              <p className="mt-5 text-xs font-bold uppercase tracking-widest text-cyan-300">Intelligent workflows</p><h3 className="mt-2 text-xl font-bold">AI healthcare</h3><p className="mt-2 text-sm leading-6 text-slate-300">An AI-inspired visual for smart information and hospital workflow support.</p>
            </motion.article>
          </div>
        </div>
      </section>


      {/* Doctor profiles and patient experience carousel */}
      <section id="doctors" className="scroll-mt-24 bg-white py-24">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <motion.div initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}>
              <p className="text-xs font-bold uppercase tracking-[.22em] text-emerald-700">Meet your care team</p>
              <h2 className="mt-3 max-w-2xl text-3xl font-black tracking-tight text-slate-950 sm:text-5xl">Experienced people. Personal care.</h2>
              <p className="mt-4 max-w-2xl leading-7 text-slate-500">Get to know the specialists who may support your healthcare journey. Profiles shown here are sample content until your hospital details are added.</p>
            </motion.div>
            <div className="flex gap-2">
              <button onClick={() => setDoctorStart((v) => (v + doctors.length - 1) % doctors.length)} aria-label="Previous doctors" className="grid h-12 w-12 place-items-center rounded-full border border-slate-200 text-slate-700 transition hover:border-emerald-600 hover:bg-emerald-700 hover:text-white"><ChevronLeft /></button>
              <button onClick={() => setDoctorStart((v) => (v + 1) % doctors.length)} aria-label="Next doctors" className="grid h-12 w-12 place-items-center rounded-full border border-slate-200 text-slate-700 transition hover:border-emerald-600 hover:bg-emerald-700 hover:text-white"><ChevronRight /></button>
            </div>
          </div>
          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {doctors.map((_, i) => {
              const ordered = doctors[(i + doctorStart) % doctors.length];
              return <motion.article key={ordered.name} initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: .15 }} transition={{ duration: .55, delay: i * .07 }} whileHover={{ y: -8 }} className="group overflow-hidden rounded-[1.7rem] border border-slate-100 bg-white shadow-[0_15px_55px_rgba(15,23,42,.07)]">
                <div className="relative h-72 overflow-hidden bg-emerald-50"><img src={ordered.image} alt={`Sample portrait of ${ordered.name}`} className="h-full w-full object-cover object-top transition duration-700 group-hover:scale-105" /><span className="absolute left-4 top-4 rounded-full border border-white/60 bg-white/90 px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-emerald-800 backdrop-blur">{ordered.tag}</span></div>
                <div className="p-5"><h3 className="text-lg font-extrabold text-slate-950">{ordered.name}</h3><p className="mt-1 text-sm font-semibold text-emerald-700">{ordered.role}</p><p className="mt-3 text-xs text-slate-500">{ordered.experience}</p><a href="#appointment" className="mt-5 inline-flex items-center gap-2 text-sm font-bold text-slate-800 transition group-hover:text-emerald-700">Request appointment <ArrowRight size={15} /></a></div>
              </motion.article>
            })}
          </div>
          <p className="mt-4 text-center text-xs text-slate-400">Demo doctor profiles and stock portraits. Replace with approved doctor profiles and photographs before publishing.</p>
        </div>
      </section>

      <section id="patient-stories" className="relative overflow-hidden bg-gradient-to-br from-emerald-950 via-emerald-900 to-slate-950 py-24 text-white">
        <div className="pointer-events-none absolute -right-20 -top-20 h-80 w-80 rounded-full bg-emerald-400/10 blur-3xl" />
        <div className="relative mx-auto grid max-w-7xl gap-12 px-5 sm:px-8 lg:grid-cols-[.9fr_1.1fr] lg:items-center">
          <motion.div initial={{ opacity: 0, x: -25 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }}>
            <p className="text-xs font-bold uppercase tracking-[.22em] text-emerald-300">Patient-first experience</p>
            <h2 className="mt-3 text-3xl font-black leading-tight sm:text-5xl">Every patient deserves to feel heard.</h2>
            <p className="mt-5 max-w-lg leading-8 text-emerald-100/80">A welcoming experience starts with clear information, thoughtful communication and coordinated care for patients and families.</p>
            <a href="#appointment" className="mt-8 inline-flex items-center gap-2 rounded-xl bg-white px-6 py-3.5 text-sm font-extrabold text-emerald-900 transition hover:-translate-y-1">Plan your visit <ArrowRight size={16} /></a>
          </motion.div>
          <motion.div key={storyIndex} initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .45 }} className="rounded-[2rem] border border-white/15 bg-white/10 p-7 shadow-2xl backdrop-blur-xl sm:p-10">
            <div className="flex items-center justify-between"><span className="rounded-full bg-emerald-300/15 px-3 py-1.5 text-[10px] font-bold uppercase tracking-widest text-emerald-200">Patient story preview</span><span className="text-xs text-emerald-100/60">{storyIndex + 1} / {patientStories.length}</span></div>
            <div className="mt-8 flex items-center gap-4"><img src={patientStories[storyIndex].image} alt="Illustrative patient portrait" className="h-16 w-16 rounded-2xl object-cover ring-2 ring-white/30" /><div><h3 className="text-lg font-extrabold">{patientStories[storyIndex].name}</h3><p className="mt-1 text-xs text-emerald-200">{patientStories[storyIndex].detail}</p></div></div>
            <p className="mt-7 text-xl font-medium leading-9 text-white sm:text-2xl">“{patientStories[storyIndex].text}”</p>
            <div className="mt-8 flex items-center justify-between"><div className="flex gap-2">{patientStories.map((story, i) => <button key={story.name} onClick={() => setStoryIndex(i)} aria-label={`Show patient story ${i + 1}`} className={`h-2 rounded-full transition-all ${storyIndex === i ? "w-9 bg-emerald-300" : "w-2 bg-white/35"}`} />)}</div><div className="flex gap-2"><button onClick={() => setStoryIndex(v => (v + patientStories.length - 1) % patientStories.length)} aria-label="Previous patient story" className="grid h-10 w-10 place-items-center rounded-full border border-white/20 hover:bg-white/10"><ChevronLeft size={18} /></button><button onClick={() => setStoryIndex(v => (v + 1) % patientStories.length)} aria-label="Next patient story" className="grid h-10 w-10 place-items-center rounded-full border border-white/20 hover:bg-white/10"><ChevronRight size={18} /></button></div></div>
            <p className="mt-7 border-t border-white/10 pt-4 text-[11px] leading-5 text-emerald-100/60">Illustrative sample content and stock portraits only — not real patient reviews or endorsements. Replace only with consented, verified stories.</p>
          </motion.div>
        </div>
      </section>

      <section id="specialties" className="mx-auto max-w-7xl scroll-mt-24 px-5 py-20 sm:px-8">
        <div className="mx-auto max-w-2xl text-center"><p className="text-xs font-bold uppercase tracking-[0.2em] text-emerald-700">Medical specialties</p><h2 className="mt-4 text-3xl font-extrabold tracking-tight text-slate-950 sm:text-4xl">Expertise across multiple specialties</h2><p className="mt-4 leading-7 text-slate-500">Explore the departments and care areas your hospital provides. Edit this list to match your actual services.</p></div>
        <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">{specialties.map((item, i) => <motion.div key={item.title} initial={{ opacity: 0, y: 22 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: .15 }} transition={{ duration: .45, delay: (i % 4) * .06 }} whileHover={{ y: -6 }} className="group rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-emerald-200 hover:shadow-xl hover:shadow-emerald-950/5"><span className="inline-flex rounded-2xl bg-emerald-50 p-3.5 text-emerald-700 transition group-hover:bg-emerald-700 group-hover:text-white"><item.icon size={22} /></span><h3 className="mt-4 font-bold text-slate-900">{item.title}</h3><p className="mt-2 text-sm leading-6 text-slate-500">{item.desc}</p></motion.div>)}</div>
      </section>

      <section id="features" className="scroll-mt-24 bg-slate-50 py-20"><div className="mx-auto max-w-7xl px-5 sm:px-8"><div className="mx-auto max-w-2xl text-center"><p className="text-xs font-bold uppercase tracking-[0.2em] text-emerald-700">PharmaOS platform</p><h2 className="mt-4 text-3xl font-extrabold tracking-tight text-slate-950 sm:text-4xl">Everything your hospital needs</h2><p className="mt-4 leading-7 text-slate-500">A connected set of tools designed to simplify everyday hospital administration and patient care workflows.</p></div>
        <motion.div variants={staggerReveal} initial="hidden" whileInView="visible" viewport={{ once: true, amount: 0.12 }} className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{features.map((feature) => <motion.div variants={cardReveal} key={feature.title} className="group rounded-2xl border border-slate-200 bg-white p-6 transition hover:-translate-y-1 hover:border-emerald-200 hover:shadow-xl hover:shadow-emerald-950/5"><span className="inline-flex rounded-2xl bg-emerald-50 p-3.5 text-emerald-700 transition group-hover:bg-emerald-700 group-hover:text-white"><feature.icon size={22} /></span><h3 className="mt-5 text-lg font-bold">{feature.title}</h3><p className="mt-2 text-sm leading-6 text-slate-500">{feature.desc}</p></motion.div>)}</motion.div>
      </div></section>

      <section id="about" className="mx-auto max-w-7xl scroll-mt-24 px-5 py-20 sm:px-8"><motion.div initial="hidden" whileInView="visible" viewport={{ once: true, amount: 0.25 }} variants={scrollReveal} className="grid gap-10 lg:grid-cols-[.8fr_1.2fr] lg:items-center"><div><p className="text-xs font-bold uppercase tracking-[0.2em] text-emerald-700">About PharmaOS</p><h2 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-4xl">Bring hospital teams and workflows together.</h2></div><p className="text-base leading-8 text-slate-600">PharmaOS is a hospital management platform designed to organize patient services, appointments, pharmacy, billing and operational workflows in one digital workspace.</p></motion.div></section>


      {/* Appointment booking and hospital contact */}
      <section id="appointment" className="scroll-mt-24 bg-emerald-50/70 py-20">
        <div className="mx-auto grid max-w-7xl gap-12 px-5 sm:px-8 lg:grid-cols-[1.05fr_.95fr]">
          <motion.div initial={{ opacity: 0, x: -25 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} className="rounded-3xl border border-emerald-100 bg-white p-6 shadow-xl shadow-emerald-950/5 sm:p-9">
            <p className="text-xs font-bold uppercase tracking-[.2em] text-emerald-700">Book a visit</p>
            <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-slate-950">Request an appointment</h2>
            <p className="mt-3 text-sm leading-6 text-slate-500">Share your details and preferred visit time. The hospital team can confirm availability with you.</p>
            <form className="mt-7 grid gap-4 sm:grid-cols-2" onSubmit={(event) => { event.preventDefault(); setBookingSubmitted(true); }}>
              <label className="text-sm font-semibold text-slate-700">Patient name<input required name="patientName" placeholder="Enter your name" className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 font-normal outline-none transition focus:border-emerald-500 focus:ring-4 focus:ring-emerald-100" /></label>
              <label className="text-sm font-semibold text-slate-700">Mobile number<input required name="phone" type="tel" pattern="[0-9+() -]{8,18}" placeholder="Enter mobile number" className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 font-normal outline-none transition focus:border-emerald-500 focus:ring-4 focus:ring-emerald-100" /></label>
              <label className="text-sm font-semibold text-slate-700">Department<select required name="department" defaultValue="" className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 font-normal outline-none focus:border-emerald-500"><option value="" disabled>Select department</option>{specialties.map((item) => <option key={item.title}>{item.title}</option>)}</select></label>
              <label className="text-sm font-semibold text-slate-700">Preferred date<input required name="date" type="date" min={new Date().toISOString().slice(0, 10)} className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 font-normal outline-none focus:border-emerald-500" /></label>
              <label className="text-sm font-semibold text-slate-700 sm:col-span-2">Message (optional)<textarea name="message" rows={3} placeholder="Tell us briefly how we can help" className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 font-normal outline-none focus:border-emerald-500" /></label>
              <button type="submit" className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-700 px-6 py-3.5 text-sm font-bold text-white transition hover:bg-emerald-800 sm:col-span-2">Request appointment <CalendarCheck size={17} /></button>
              {bookingSubmitted && <p role="status" className="rounded-xl bg-amber-50 p-3 text-sm text-amber-800 sm:col-span-2">This is a frontend demo form. Connect it to your PharmaOS appointment API to save bookings and send confirmations.</p>}
            </form>
          </motion.div>
          <motion.div initial={{ opacity: 0, x: 25 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} className="flex flex-col justify-center">
            <p className="text-xs font-bold uppercase tracking-[.2em] text-emerald-700">We're here to help</p><h2 className="mt-3 text-3xl font-extrabold tracking-tight text-slate-950">Contact & find us</h2><p className="mt-4 leading-7 text-slate-600">Add your hospital's verified contact details and address here so patients and families can reach the right team before visiting.</p>
            <div className="mt-7 space-y-4">
              <div className="flex items-center gap-4 rounded-2xl bg-white p-4 shadow-sm"><span className="rounded-xl bg-emerald-50 p-3 text-emerald-700"><Phone size={20} /></span><div><p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Phone</p><p className="font-bold text-slate-800">Add hospital phone number</p></div></div>
              <div className="flex items-center gap-4 rounded-2xl bg-white p-4 shadow-sm"><span className="rounded-xl bg-emerald-50 p-3 text-emerald-700"><Mail size={20} /></span><div><p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Email</p><p className="font-bold text-slate-800">Add hospital email address</p></div></div>
              <div className="flex items-center gap-4 rounded-2xl bg-white p-4 shadow-sm"><span className="rounded-xl bg-emerald-50 p-3 text-emerald-700"><MapPin size={20} /></span><div><p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Location</p><p className="font-bold text-slate-800">Add full hospital address</p></div></div>
              <div className="flex items-center gap-4 rounded-2xl bg-white p-4 shadow-sm"><span className="rounded-xl bg-emerald-50 p-3 text-emerald-700"><Clock size={20} /></span><div><p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Visiting hours</p><p className="font-bold text-slate-800">Add verified consultation hours</p></div></div>
            </div>
            <a href="https://www.google.com/maps/search/?api=1&query=hospital" target="_blank" rel="noreferrer" className="mt-6 inline-flex items-center gap-2 self-start rounded-xl border border-emerald-200 bg-white px-5 py-3 text-sm font-bold text-emerald-800 hover:bg-emerald-50">Open Google Maps <MapPin size={17} /></a>
          </motion.div>
        </div>
      </section>

      <section id="contact" className="scroll-mt-24 px-5 pb-20 sm:px-8"><motion.div initial="hidden" whileInView="visible" viewport={{ once: true, amount: 0.2 }} variants={scrollReveal} className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-7 rounded-[2rem] bg-emerald-50 p-8 sm:p-12 lg:flex-row lg:items-center"><div><p className="text-xs font-bold uppercase tracking-[0.2em] text-emerald-700">Get started</p><h2 className="mt-3 text-3xl font-extrabold tracking-tight text-slate-950">Ready to manage your hospital smarter?</h2><p className="mt-3 max-w-2xl text-sm leading-6 text-slate-600">Create your PharmaOS account or sign in to continue to your workspace.</p></div><div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row"><Link href="/login" className="rounded-xl border border-slate-200 bg-white px-6 py-3.5 text-center text-sm font-bold text-slate-700 hover:border-emerald-300">Login</Link><Link href="/register" className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-700 px-6 py-3.5 text-sm font-bold text-white hover:bg-emerald-800">Register Now <ArrowRight size={16} /></Link></div></motion.div></section>

      <footer className="border-t border-slate-100 bg-white"><div className="mx-auto flex max-w-7xl flex-col justify-between gap-4 px-5 py-8 text-xs text-slate-500 sm:px-8 md:flex-row md:items-center"><div className="flex items-center gap-2 font-bold text-slate-800"><span className="grid h-8 w-8 place-items-center rounded-lg bg-emerald-700 text-white"><HeartPulse size={17} /></span> PharmaOS</div><p>© {new Date().getFullYear()} PharmaOS. All rights reserved.</p><div className="flex gap-5"><Link href="/login" className="hover:text-emerald-700">Login</Link><Link href="/register" className="hover:text-emerald-700">Register</Link></div></div></footer>
    </main>
  );
}
