import { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { ChevronRight, Shield, Calendar, CreditCard, Users, Mail, MapPin, Phone, Clock } from 'lucide-react';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { collection, query, onSnapshot, orderBy } from 'firebase/firestore';
import { Booking } from '../types';

interface LandingPageProps {
  onLogin: () => void;
}

export default function LandingPage({ onLogin }: LandingPageProps) {
  const [bookings, setBookings] = useState<Booking[]>([]);

  useEffect(() => {
    const path = 'bookings';
    const q = query(collection(db, path), orderBy('createdAt', 'desc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      setBookings(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as Booking[]);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    });
    return () => unsubscribe();
  }, []);

  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() + i);
    return d.toISOString().split('T')[0];
  });
  
  const hourSlots = ['08:00', '10:00', '12:00', '14:00', '16:00', '18:00', '20:00'];

  return (
    <div className="relative">
      {/* Navigation */}
      <nav className="fixed top-0 left-0 right-0 z-50 bg-white/60 backdrop-blur-xl border-b border-white/20 px-6 h-20 flex items-center">
        <div className="max-w-7xl mx-auto w-full flex justify-between items-center">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-petrol-600 rounded-2xl flex items-center justify-center shadow-lg shadow-petrol-600/20">
              <Shield className="text-white w-6 h-6" />
            </div>
            <span className="font-bold text-lg tracking-tight text-neutral-900 font-display">MAENDELEO <span className="text-petrol-700">STADIUM</span></span>
          </div>
          <div className="hidden md:flex items-center gap-10 text-sm font-semibold text-neutral-600">
            <a href="#home" className="hover:text-petrol-700 transition-colors">Home</a>
            <a href="#schedule" className="hover:text-petrol-700 transition-colors">Schedule</a>
            <a href="#about" className="hover:text-petrol-700 transition-colors">About Us</a>
            <a href="#contact" className="hover:text-petrol-700 transition-colors">Contacts</a>
            <button 
              onClick={onLogin}
              className="px-6 py-2.5 bg-neutral-900 text-white rounded-2xl hover:bg-petrol-800 transition-all font-bold shadow-xl shadow-neutral-900/10"
            >
              Book Now
            </button>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section id="home" className="relative h-[90vh] flex items-center justify-center overflow-hidden">
        {/* Background Image with Overlay */}
        <div className="absolute inset-0 z-0">
          <img 
            src="https://images.unsplash.com/photo-1574629810360-7efbbe195018?q=80&w=2000&auto=format&fit=crop" 
            alt="Stadium Background" 
            className="w-full h-full object-cover"
            referrerPolicy="no-referrer"
          />
          <div className="absolute inset-0 bg-neutral-950/60 transition-opacity"></div>
        </div>

        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, ease: "easeOut" }}
          className="relative z-10 text-center px-6 max-w-4xl"
        >
          <motion.span 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.2 }}
            className="inline-block px-4 py-1.5 bg-petrol-600/20 text-petrol-400 rounded-full text-xs font-semibold uppercase tracking-widest mb-6 border border-petrol-500/30"
          >
            Maendeleo Stadium Ticket Booking
          </motion.span>
          <h1 className="text-5xl md:text-7xl font-bold text-white mb-8 leading-tight font-display tracking-tight">
            [WELCOME TO <br/>
            <span className="text-petrol-500">MAENDELEO STADIUM]</span>
          </h1>
          <p className="text-lg md:text-xl text-neutral-300 mb-10 max-w-2xl mx-auto font-light">
            Empowering teams and athletes with a seamless pitch booking experience. Secure your space, manage your payment, and focus on the game.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <button 
              onClick={onLogin}
              className="w-full sm:w-auto px-8 py-4 bg-petrol-600 text-white rounded-full font-bold text-lg hover:bg-petrol-500 transition-all flex items-center justify-center gap-2 group shadow-lg shadow-petrol-900/20"
            >
              Book Your Pitch <ChevronRight className="group-hover:translate-x-1 transition-transform" />
            </button>
            <a 
              href="#about"
              className="w-full sm:w-auto px-8 py-4 bg-white/10 text-white rounded-full font-bold text-lg hover:bg-white/20 transition-all backdrop-blur-sm"
            >
              Learn More
            </a>
          </div>
        </motion.div>

        {/* Subtle Bottom Scroll Indicator */}
        <motion.div 
          animate={{ y: [0, 10, 0] }}
          transition={{ repeat: Infinity, duration: 2 }}
          className="absolute bottom-10 left-1/2 -translate-x-1/2 z-10"
        >
          <div className="w-1 h-12 rounded-full bg-gradient-to-b from-petrol-500 to-transparent"></div>
        </motion.div>
      </section>

      {/* Availability Schedule Section */}
      <section id="schedule" className="py-24 bg-neutral-50 border-b border-petrol-100">
        <div className="max-w-7xl mx-auto px-6">
          <div className="flex flex-col md:row md:items-end justify-between gap-6 mb-12">
            <div>
              <span className="text-petrol-700 font-bold uppercase tracking-widest text-xs">Live Status</span>
              <h2 className="text-4xl md:text-5xl font-black text-neutral-900 mt-4 leading-none font-display tracking-tight">Weekly Schedule</h2>
              <p className="text-neutral-500 mt-4 max-w-xl font-medium">Check real-time availability for our pitches before making your reservation.</p>
            </div>
            <button onClick={onLogin} className="px-8 py-3 bg-petrol-700 text-white rounded-2xl font-black hover:bg-petrol-800 transition-all shadow-lg shadow-petrol-700/20">
              Claim an Open Slot
            </button>
          </div>

          <div className="bg-white rounded-[40px] p-8 border border-neutral-100 shadow-sm overflow-x-auto">
            <div className="min-w-[1000px]">
              <div className="grid grid-cols-8 gap-4 mb-8">
                <div className="p-4"></div>
                {days.map(date => {
                  const d = new Date(date);
                  return (
                    <div key={date} className="p-4 bg-neutral-50 rounded-2xl text-center border border-neutral-100">
                      <span className="block text-[10px] font-black text-neutral-400 uppercase tracking-widest mb-1">{d.toLocaleDateString('en-US', { weekday: 'short' })}</span>
                      <span className="text-xl font-black text-neutral-900">{d.getDate()}</span>
                    </div>
                  );
                })}
              </div>

              <div className="space-y-4">
                {hourSlots.map(time => (
                  <div key={time} className="grid grid-cols-8 gap-4 items-center">
                    <div className="text-right pr-6 font-black text-neutral-400 text-xs tracking-tighter tabular-nums flex items-center justify-end gap-2">
                       <Clock size={12} /> {time}
                    </div>
                    {days.map(date => {
                       const isBooked = bookings.some(b => b.date === date && b.time === time && (b.status === 'approved' || b.status === 'pending'));
                       return (
                         <div
                           key={`${date}-${time}`}
                           className={`p-4 rounded-2xl border-2 transition-all flex flex-col items-center justify-center gap-1 ${
                             isBooked 
                               ? 'bg-rose-50 border-rose-50 text-rose-300' 
                               : 'bg-petrol-50/30 border-petrol-50 text-petrol-700'
                           }`}
                         >
                           <span className="text-[10px] font-black uppercase tracking-widest leading-none">
                             {isBooked ? 'Reserved' : 'Available'}
                           </span>
                           {!isBooked && <div className="w-1.5 h-1.5 rounded-full bg-petrol-500 animate-pulse"></div>}
                         </div>
                       );
                    })}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* About Section */}
      <section id="about" className="py-24 bg-white">
        <div className="max-w-7xl mx-auto px-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
            <div>
              <span className="text-petrol-700 font-bold uppercase tracking-widest text-xs">Our Mission</span>
              <h2 className="text-4xl md:text-5xl font-black text-neutral-900 mt-4 mb-8 leading-tight font-display tracking-tight">
                Beyond Just a Game, <br/>It's a Community.
              </h2>
              <p className="text-neutral-600 text-lg mb-8 leading-relaxed">
                Maendeleo Stadium is dedicated to providing world-class facilities for local teams and professional athletes. Our management system ensures that every pitch is utilized effectively, giving everyone a fair chance to play.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                {[
                  { icon: Calendar, title: "Easy Booking", desc: "Book your favorite pitch in seconds." },
                  { icon: CreditCard, title: "Secure Payment", desc: "Safe and transparent transactions." },
                  { icon: Users, title: "Team Focused", desc: "Designed for coaches and team leads." },
                  { icon: Shield, title: "Reliable Service", desc: "Real-time updates and support." },
                ].map((item, i) => (
                  <div key={i} className="flex gap-4">
                    <div className="flex-shrink-0 w-10 h-10 bg-petrol-50 rounded-lg flex items-center justify-center text-petrol-700">
                      <item.icon size={20} />
                    </div>
                    <div>
                      <h4 className="font-bold text-neutral-900">{item.title}</h4>
                      <p className="text-sm text-neutral-500">{item.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <div className="relative">
              <img 
                src="https://images.unsplash.com/photo-1551958219-acbc608c6377?q=80&w=1000&auto=format&fit=crop" 
                alt="About Stadium" 
                className="rounded-3xl shadow-2xl"
                referrerPolicy="no-referrer"
              />
              <div className="absolute -bottom-6 -right-6 w-48 h-48 bg-petrol-700 rounded-3xl -z-10"></div>
            </div>
          </div>
        </div>
      </section>

      {/* Gallery Section */}
      <section className="py-24 bg-neutral-50 overflow-hidden">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center mb-16">
            <span className="text-petrol-700 font-bold uppercase tracking-widest text-xs">Our Facilities</span>
            <h2 className="text-4xl font-black text-neutral-900 mt-2 font-display tracking-tight">World Class Grounds</h2>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-6">
            {[
              "https://images.unsplash.com/photo-1577223625816-7546f13df95d?q=80&w=800&auto=format&fit=crop",
              "https://images.unsplash.com/photo-1556056504-5c7696c4c28d?q=80&w=800&auto=format&fit=crop",
              "https://images.unsplash.com/photo-1563299796-17596ed6b017?q=80&w=800&auto=format&fit=crop",
              "https://images.unsplash.com/photo-1529900948632-5a334a1057ec?q=80&w=800&auto=format&fit=crop",
              "https://images.unsplash.com/photo-1624880351068-80f0494df07c?q=80&w=800&auto=format&fit=crop",
              "https://images.unsplash.com/photo-1543351611-58f69d7c1781?q=80&w=800&auto=format&fit=crop",
              "https://images.unsplash.com/photo-1517927033932-b3d18e61fb3a?q=80&w=800&auto=format&fit=crop",
              "https://images.unsplash.com/photo-1536122221558-dc6b34299b82?q=80&w=800&auto=format&fit=crop"
            ].map((img, i) => (
              <motion.div 
                key={i}
                whileHover={{ scale: 1.05 }}
                className={`relative rounded-3xl overflow-hidden aspect-square h-full shadow-lg ${i % 3 === 0 ? 'md:col-span-2 md:row-span-2' : ''}`}
              >
                <img src={img} alt="Stadium Facility" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Contact Section */}
      <section id="contact" className="py-24 bg-neutral-900 text-white">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-black mb-4">Contact Us</h2>
            <p className="text-neutral-400">Have questions? We're here to help you get on the pitch.</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-12">
            <div className="flex flex-col items-center text-center p-8 bg-neutral-800 rounded-2xl">
              <MapPin className="text-petrol-500 mb-6 w-10 h-10" />
              <h3 className="text-xl font-bold mb-2">Location</h3>
              <p className="text-neutral-400">123 Sports Avenue, Green City</p>
            </div>
            <div className="flex flex-col items-center text-center p-8 bg-neutral-800 rounded-2xl">
              <Phone className="text-petrol-500 mb-6 w-10 h-10" />
              <h3 className="text-xl font-bold mb-2">Phone</h3>
              <p className="text-neutral-400">+254 700 000 000</p>
            </div>
            <div className="flex flex-col items-center text-center p-8 bg-neutral-800 rounded-2xl">
              <Mail className="text-petrol-500 mb-6 w-10 h-10" />
              <h3 className="text-xl font-bold mb-2">Email</h3>
              <p className="text-neutral-400">info@maendeleostadium.com</p>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-12 border-t border-petrol-100 bg-white">
        <div className="max-w-7xl mx-auto px-6 flex flex-col md:row justify-between items-center gap-6">
          <div className="flex items-center gap-2">
            <Shield className="text-petrol-700 w-5 h-5" />
            <span className="font-bold text-lg tracking-tight text-neutral-900">MAENDELEO STADIUM</span>
          </div>
          <p className="text-neutral-500 text-sm">© 2026 Maendeleo Stadium. All Rights Reserved.</p>
          <div className="flex gap-4">
            <div className="w-8 h-8 rounded-full bg-neutral-100 flex items-center justify-center hover:bg-petrol-100 transition-colors cursor-pointer">
              <span className="text-xs font-bold">In</span>
            </div>
            <div className="w-8 h-8 rounded-full bg-neutral-100 flex items-center justify-center hover:bg-petrol-100 transition-colors cursor-pointer">
              <span className="text-xs font-bold">X</span>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
