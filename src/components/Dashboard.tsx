import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { auth, db, handleFirestoreError, OperationType } from '../lib/firebase';
import { signOut } from 'firebase/auth';
import { collection, query, where, onSnapshot, addDoc, updateDoc, doc, serverTimestamp, orderBy, limit } from 'firebase/firestore';
import { UserProfile, Booking, BookingStatus, PaymentStatus } from '../types';
import { 
  LayoutDashboard, 
  PlusCircle, 
  CalendarCheck, 
  Settings, 
  LogOut, 
  Bell, 
  Search, 
  Clock, 
  MapPin, 
  CheckCircle, 
  XCircle,
  MoreVertical,
  Filter,
  Shield,
  ChevronRight,
  Users,
  CreditCard,
  Upload,
  Image as ImageIcon,
  AlertCircle,
  ExternalLink,
  ChevronLeft,
  Trash2,
  ChevronLeft as ChevronLeftIcon,
  TrendingUp,
  BookOpen,
  Calendar,
  MessageSquare,
  Send,
  CheckCircle2,
  ArrowLeft
} from 'lucide-react';
import { format, addDays, startOfWeek, addWeeks, subWeeks, isSameDay, parseISO } from 'date-fns';

interface DashboardProps {
  profile: UserProfile;
}

const PITCH_CONFIG = {
  'Main Stadium Pitch': { price: 5000, color: 'bg-petrol-600' },
  'Training Ground A': { price: 2500, color: 'bg-blue-600' },
  'Training Ground B': { price: 2500, color: 'bg-indigo-600' },
  'Indoor Arena': { price: 3500, color: 'bg-amber-600' }
};

export default function Dashboard({ profile }: DashboardProps) {
  const [activeTab, setActiveTab] = useState<'overview' | 'bookings' | 'admin_queue' | 'payments' | 'availability' | 'settings' | 'support'>('overview');
  const [statusFilter, setStatusFilter] = useState<BookingStatus | 'all'>('all');
  const [paymentFilter, setPaymentFilter] = useState<PaymentStatus | 'all'>('all');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [adminTickets, setAdminTickets] = useState<any[]>([]);
  const [selectedSupportTicketId, setSelectedSupportTicketId] = useState<string | null>(null);
  const [showBookingModal, setShowBookingModal] = useState(false);
  const [preFilledBooking, setPreFilledBooking] = useState<{date: string, time: string} | null>(null);
  const [selectedBookingForPayment, setSelectedBookingForPayment] = useState<Booking | null>(null);
  const [selectedBookingForEdit, setSelectedBookingForEdit] = useState<Booking | null>(null);
  const [showSupportChat, setShowSupportChat] = useState(false);

  const navigateToTab = (tab: typeof activeTab) => {
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  
  const [newDisplayName, setNewDisplayName] = useState(profile.displayName || '');
  const [updatingProfile, setUpdatingProfile] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  useEffect(() => {
    setNewDisplayName(profile.displayName || '');
  }, [profile.displayName]);

  const isAdmin = profile.role === 'admin';

  useEffect(() => {
    const bookingsRef = collection(db, 'bookings');
    let q;
    
    if (isAdmin) {
      q = query(bookingsRef, orderBy('createdAt', 'desc'));
    } else {
      q = query(bookingsRef, where('userId', '==', profile.uid), orderBy('createdAt', 'desc'));
    }

    const path = 'bookings';
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as Booking[];
      setBookings(data);
    }, (err) => {
      handleFirestoreError(err, OperationType.LIST, path);
    });

    return () => unsubscribe();
  }, [profile.uid, isAdmin]);

  useEffect(() => {
    if (isAdmin) {
      const q = query(collection(db, 'support_tickets'), orderBy('updatedAt', 'desc'), limit(5));
      const unsubscribe = onSnapshot(q, (snapshot) => {
        setAdminTickets(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      }, (err) => handleFirestoreError(err, OperationType.LIST, 'support_tickets'));
      return () => unsubscribe();
    }
  }, [isAdmin]);

  const handleSignOut = () => signOut(auth);

  const handleUpdateProfile = async () => {
    setUpdatingProfile(true);
    setSaveSuccess(false);
    const path = `users/${profile.uid}`;
    try {
      await updateDoc(doc(db, 'users', profile.uid), {
        displayName: newDisplayName
      });
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    } finally {
      setUpdatingProfile(false);
    }
  };

  const statusColors: Record<BookingStatus, string> = {
    pending: 'bg-amber-100 text-amber-700 border-amber-200',
    approved: 'bg-petrol-100 text-petrol-700 border-petrol-200',
    rejected: 'bg-rose-100 text-rose-700 border-rose-200',
    rescheduled: 'bg-indigo-100 text-indigo-700 border-indigo-200',
    cancelled: 'bg-neutral-100 text-neutral-400 border-neutral-200'
  };

  const paymentStatusColors: Record<PaymentStatus, string> = {
    unpaid: 'bg-neutral-100 text-neutral-500',
    pending_verification: 'bg-indigo-100 text-indigo-700',
    paid: 'bg-petrol-100 text-petrol-700'
  };

  return (
    <div className="flex h-screen bg-neutral-50 overflow-hidden font-sans">
      {/* Sidebar */}
      <aside className="hidden md:flex flex-col w-64 bg-white border-r border-neutral-100 p-6">
        <div className="flex items-center gap-3 mb-10">
          <div className="w-10 h-10 bg-petrol-700 rounded-xl flex items-center justify-center text-white shadow-lg shadow-petrol-700/20">
            <LayoutDashboard size={20} />
          </div>
          <div>
            <h2 className="font-black text-neutral-900 leading-none font-display tracking-tight">MAENDELEO</h2>
            <span className="text-[10px] uppercase tracking-widest text-neutral-400 font-bold">Stadium OS</span>
          </div>
        </div>

        <button 
          onClick={() => auth.signOut()}
          className="mb-8 flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-neutral-400 hover:text-petrol-700 transition-colors group"
        >
          <ArrowLeft size={14} className="group-hover:-translate-x-1 transition-transform" />
          Back to Website
        </button>

        <nav className="flex-1 space-y-1">
          <NavItem 
            icon={LayoutDashboard} 
            label="Overview" 
            active={activeTab === 'overview'} 
            onClick={() => setActiveTab('overview')} 
          />
          <NavItem 
            icon={CalendarCheck} 
            label="Live Schedule" 
            active={activeTab === 'availability'} 
            onClick={() => setActiveTab('availability')} 
          />
          <NavItem 
            icon={Filter} 
            label={isAdmin ? "All Bookings" : "My Bookings"} 
            active={activeTab === 'bookings'} 
            onClick={() => setActiveTab('bookings')} 
          />
          {isAdmin && (
            <>
              <NavItem 
                icon={Bell} 
                label="New Requests" 
                badge={bookings.filter(b => b.status === 'pending').length}
                active={activeTab === 'admin_queue'} 
                onClick={() => setActiveTab('admin_queue')} 
              />
              <NavItem 
                icon={CreditCard} 
                label="Payments" 
                badge={bookings.filter(b => b.paymentStatus === 'pending_verification').length}
                active={activeTab === 'payments'} 
                onClick={() => setActiveTab('payments')} 
              />
              <NavItem 
                icon={MessageSquare} 
                label="Support" 
                active={activeTab === 'support'} 
                onClick={() => setActiveTab('support')} 
              />
            </>
          )}
          <NavItem 
            icon={Settings} 
            label="Settings" 
            active={activeTab === 'settings'}
            onClick={() => setActiveTab('settings')}
          />
        </nav>

        <div className="mt-auto border-t border-neutral-100 pt-6">
          <div className="flex items-center gap-3 mb-6 p-2 rounded-xl bg-neutral-50">
            <div className="w-10 h-10 rounded-full bg-petrol-100 flex items-center justify-center text-petrol-700 font-bold">
              {profile.displayName?.charAt(0) || profile.email.charAt(0)}
            </div>
            <div className="overflow-hidden">
              <p className="text-sm font-bold text-neutral-900 truncate">{profile.displayName || 'User'}</p>
              <p className="text-xs text-neutral-500 truncate">{isAdmin ? 'Administrator' : 'Team Captain'}</p>
            </div>
          </div>
          <button 
            onClick={handleSignOut}
            className="flex items-center gap-3 w-full p-3 text-neutral-500 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-all font-medium text-sm"
          >
            <LogOut size={18} /> Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col overflow-hidden relative">
        <header className="h-20 bg-white/80 backdrop-blur-md border-b border-neutral-100 flex items-center justify-between px-8 z-10">
          <div className="flex items-center gap-4">
            <h1 className="text-2xl font-black text-neutral-900 capitalize font-display tracking-tight">
              {activeTab.replace('_', ' ')}
            </h1>
            {isAdmin && activeTab === 'overview' && (
              <div className="bg-petrol-100 text-petrol-700 text-[10px] font-black uppercase px-2 py-1 rounded-full animate-pulse">
                Admin Mode Active
              </div>
            )}
          </div>
          <div className="flex items-center gap-4">
            {!isAdmin && (
              <button 
                onClick={() => setShowBookingModal(true)}
                className="flex items-center gap-2 px-5 py-2.5 bg-petrol-700 text-white rounded-full font-bold text-sm hover:bg-petrol-800 transition-all shadow-lg shadow-petrol-700/20"
              >
                <PlusCircle size={18} /> New Booking
              </button>
            )}
            <div className="w-10 h-10 rounded-full border border-neutral-200 flex items-center justify-center text-neutral-500 hover:bg-neutral-50 cursor-pointer">
              <Bell size={18} />
            </div>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto p-8">
          <AnimatePresence mode="wait">
            {activeTab === 'overview' && (
              <motion.div 
                key="overview"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="space-y-8"
              >
                {/* Stats Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                  {isAdmin ? (
                    <>
                      <StatCard 
                        label="Total Bookings" 
                        value={bookings.length.toString()} 
                        icon={BookOpen} 
                        color="text-petrol-700"
                        onClick={() => navigateToTab('bookings')}
                      />
                      <StatCard 
                        label="Upcoming Matches" 
                        value={bookings.filter(b => b.status === 'approved' && parseISO(b.date) >= new Date()).length.toString()} 
                        icon={TrendingUp} 
                        color="text-blue-600"
                        onClick={() => navigateToTab('bookings')}
                      />
                      <StatCard 
                        label="Verify Payments" 
                        value={bookings.filter(b => b.paymentStatus === 'pending_verification').length.toString()} 
                        icon={CreditCard} 
                        color="text-amber-600" 
                        urgent={bookings.some(b => b.paymentStatus === 'pending_verification')}
                        onClick={() => navigateToTab('payments')}
                      />
                      <StatCard 
                        label="New Requests" 
                        value={bookings.filter(b => b.status === 'pending').length.toString()} 
                        icon={Bell} 
                        color="text-rose-600" 
                        urgent={bookings.some(b => b.status === 'pending')}
                        onClick={() => navigateToTab('admin_queue')}
                      />
                    </>
                  ) : (
                    <>
                      <StatCard 
                        label="My Bookings" 
                        value={bookings.length.toString()} 
                        icon={CalendarCheck} 
                        color="text-petrol-700" 
                      />
                      <StatCard 
                        label="Confirmed" 
                        value={bookings.filter(b => b.status === 'approved').length.toString()} 
                        icon={CheckCircle} 
                        color="text-blue-600" 
                      />
                      <StatCard 
                        label="Total Spent" 
                        value={`KES ${bookings.filter(b => b.paymentStatus === 'paid').reduce((acc, b) => acc + b.amount, 0).toLocaleString()}`} 
                        icon={CreditCard} 
                        color="text-amber-600" 
                      />
                      <StatCard 
                        label="In Review" 
                        value={bookings.filter(b => b.status === 'pending').length.toString()} 
                        icon={Clock} 
                        color="text-rose-600" 
                      />
                    </>
                  )}
                </div>

                <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
                  {/* Recent Activity */}
                  <div className="xl:col-span-2 space-y-4">
                    <div className="flex justify-between items-center px-2">
                       <h3 className="font-black text-neutral-900">Recent Activity</h3>
                       <button onClick={() => setActiveTab('bookings')} className="text-petrol-700 text-sm font-bold flex items-center gap-1 hover:underline transition-all">View All <ChevronRight size={14} /></button>
                    </div>
                    <div className="space-y-3">
                      {bookings.slice(0, 5).map((booking) => (
                        <BookingRow 
                          key={booking.id} 
                          booking={booking} 
                          profile={profile} 
                          statusColors={statusColors} 
                          paymentStatusColors={paymentStatusColors}
                          isAdmin={isAdmin} 
                          onPayClick={() => setSelectedBookingForPayment(booking)}
                        />
                      ))}
                      {bookings.length === 0 && (
                        <div className="bg-white border-2 border-dashed border-neutral-200 rounded-[40px] p-16 text-center">
                          <div className="w-16 h-16 bg-neutral-50 rounded-full flex items-center justify-center mx-auto mb-4 text-neutral-300">
                            <CalendarCheck size={32} />
                          </div>
                          <p className="text-neutral-400 font-bold text-lg tracking-tight">No actions required.</p>
                          <p className="text-neutral-300 text-sm">Your stadium booking activity will appear here.</p>
                        </div>
                      )}
                    </div>
                  </div>

                    {/* Sidebar Widget - Instructions & Availability */}
                    <div className="space-y-6">
                      {isAdmin && (
                        <div className="bg-white border border-neutral-100 rounded-[32px] p-8">
                          <div className="flex justify-between items-center mb-6">
                            <h4 className="font-black text-neutral-900 flex items-center gap-2">
                              <MessageSquare size={18} className="text-petrol-700" /> Recent Support
                            </h4>
                            <button onClick={() => setActiveTab('support')} className="text-[10px] font-bold text-petrol-700 hover:underline">View All</button>
                          </div>
                          <div className="space-y-4">
                            {adminTickets.slice(0, 3).map(ticket => (
                              <button 
                                key={ticket.id}
                                onClick={() => {
                                  setSelectedSupportTicketId(ticket.id);
                                  setActiveTab('support');
                                }}
                                className="w-full p-4 bg-neutral-50 rounded-2xl text-left hover:bg-petrol-50 transition-all border border-transparent hover:border-petrol-100"
                              >
                                <div className="flex justify-between items-start mb-1">
                                  <span className="text-xs font-black text-neutral-900 truncate pr-2">{ticket.userName}</span>
                                  <span className={`text-[8px] font-black uppercase px-2 py-0.5 rounded-full ${ticket.status === 'active' ? 'bg-petrol-100 text-petrol-700' : 'bg-neutral-100 text-neutral-500'}`}>
                                    {ticket.status}
                                  </span>
                                </div>
                                <h5 className="text-[11px] font-bold text-neutral-700 mb-1">{ticket.subject || 'Technical Support'}</h5>
                                <p className="text-[10px] text-neutral-400 line-clamp-1 italic">"{ticket.lastMessage}"</p>
                              </button>
                            ))}
                            {adminTickets.length === 0 && (
                              <div className="py-6 text-center text-neutral-300 text-xs italic">No active tickets</div>
                            )}
                          </div>
                        </div>
                      )}

                      {!isAdmin && (
                        <div className="bg-neutral-900 bg-[url('https://images.unsplash.com/photo-1508098682722-e99c43a406b2?q=80&w=1000&auto=format&fit=crop')] bg-cover bg-center rounded-[32px] p-8 text-white relative overflow-hidden group">
                           <div className="absolute inset-0 bg-petrol-950/90 transition-opacity group-hover:bg-petrol-950/80"></div>
                           <div className="relative z-10">
                            <CreditCard className="mb-4 text-petrol-400" size={32} />
                            <h3 className="text-2xl font-black mb-4">Payment Guide</h3>
                            <div className="space-y-4">
                              <div className="flex gap-3">
                                <div className="w-6 h-6 rounded-full bg-petrol-500 flex items-center justify-center text-[10px] font-bold">1</div>
                                <p className="text-xs text-neutral-300 leading-relaxed font-medium">Send exact amount to M-PESA: <br/><span className="text-white font-black">Buy Goods Till - 987654</span></p>
                              </div>
                              <div className="flex gap-3">
                                <div className="w-6 h-6 rounded-full bg-petrol-500 flex items-center justify-center text-[10px] font-bold">2</div>
                                <p className="text-xs text-neutral-300 leading-relaxed font-medium">Capture a screenshot of the successful transaction.</p>
                              </div>
                              <div className="flex gap-3">
                                <div className="w-6 h-6 rounded-full bg-petrol-500 flex items-center justify-center text-[10px] font-bold">3</div>
                                <p className="text-xs text-neutral-300 leading-relaxed font-medium">Click on 'Submit Receipt' in your booking and upload the image.</p>
                              </div>
                            </div>
                           </div>
                        </div>
                      )}

                    <div className="bg-white border border-neutral-100 rounded-[32px] p-8">
                      <h4 className="font-black text-neutral-900 mb-6 flex items-center gap-2">
                        <MapPin size={18} className="text-petrol-700" /> Ground Stats
                      </h4>
                      <div className="space-y-4">
                        <PitchStat label="Main Stadium" capacity="60,000" status="Available" />
                        <PitchStat label="Training A" capacity="1,000" status="Booked" warning />
                        <PitchStat label="Indoor Hall" capacity="5,000" status="Available" />
                      </div>
                    </div>
                  </div>
                </div>
              </motion.div>
            )}

            {(activeTab === 'bookings' || activeTab === 'admin_queue' || activeTab === 'payments') && (
               <motion.div
                key="list"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="space-y-4"
               >
                 <div className="flex flex-col md:flex-row items-center gap-4 mb-6">
                    <div className="flex-1 relative w-full">
                       <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-neutral-400" size={18} />
                       <input className="w-full pl-12 pr-4 py-3 bg-white border border-neutral-200 rounded-2xl outline-none focus:border-petrol-500 transition-all font-medium" placeholder="Search by pitch or user..." />
                    </div>
                    
                    {isAdmin && activeTab === 'bookings' && (
                      <div className="flex flex-col xl:flex-row items-center gap-3 w-full md:w-auto">
                        <div className="flex items-center gap-2 w-full md:w-auto">
                          <select 
                            value={statusFilter}
                            onChange={(e) => setStatusFilter(e.target.value as any)}
                            className="flex-1 md:flex-none px-4 py-3 bg-white border border-neutral-200 rounded-2xl text-xs font-bold text-neutral-600 outline-none focus:border-petrol-500"
                          >
                            <option value="all">All Statuses</option>
                            <option value="pending">Pending</option>
                            <option value="approved">Approved</option>
                            <option value="rejected">Rejected</option>
                            <option value="cancelled">Cancelled</option>
                          </select>
                          <select 
                            value={paymentFilter}
                            onChange={(e) => setPaymentFilter(e.target.value as any)}
                            className="flex-1 md:flex-none px-4 py-3 bg-white border border-neutral-200 rounded-2xl text-xs font-bold text-neutral-600 outline-none focus:border-petrol-500"
                          >
                            <option value="all">All Payments</option>
                            <option value="unpaid">Unpaid</option>
                            <option value="pending_verification">Verifying</option>
                            <option value="paid">Paid</option>
                          </select>
                        </div>
                        
                        <div className="flex items-center gap-2 w-full md:w-auto">
                          <div className="flex items-center gap-1.5 px-3 py-2.5 bg-white border border-neutral-200 rounded-2xl">
                            <span className="text-[10px] font-black text-neutral-400 uppercase">From</span>
                            <input 
                              type="date" 
                              value={startDate}
                              onChange={(e) => setStartDate(e.target.value)}
                              className="text-xs font-bold text-neutral-600 outline-none bg-transparent"
                            />
                          </div>
                          <div className="flex items-center gap-1.5 px-3 py-2.5 bg-white border border-neutral-200 rounded-2xl">
                            <span className="text-[10px] font-black text-neutral-400 uppercase">To</span>
                            <input 
                              type="date" 
                              value={endDate}
                              onChange={(e) => setEndDate(e.target.value)}
                              className="text-xs font-bold text-neutral-600 outline-none bg-transparent"
                            />
                          </div>
                          {(startDate || endDate) && (
                            <button 
                              onClick={() => { setStartDate(''); setEndDate(''); }}
                              className="p-3 text-neutral-400 hover:text-rose-500 transition-colors"
                              title="Clear dates"
                            >
                              <XCircle size={18} />
                            </button>
                          )}
                        </div>
                      </div>
                    )}

                    <button className="p-3 bg-white border border-neutral-200 rounded-2xl text-neutral-500 hover:bg-neutral-50 transition-all">
                      <Filter size={18} />
                    </button>
                 </div>
                 <div className="space-y-3">
                   {(activeTab === 'admin_queue' 
                      ? bookings.filter(b => b.status === 'pending') 
                      : activeTab === 'payments' 
                      ? bookings.filter(b => b.paymentStatus === 'pending_verification')
                      : activeTab === 'bookings' && isAdmin
                      ? bookings.filter(b => {
                          const matchesStatus = statusFilter === 'all' || b.status === statusFilter;
                          const matchesPayment = paymentFilter === 'all' || b.paymentStatus === paymentFilter;
                          
                          let matchesDate = true;
                          if (startDate && endDate) {
                            matchesDate = b.date >= startDate && b.date <= endDate;
                          } else if (startDate) {
                            matchesDate = b.date >= startDate;
                          } else if (endDate) {
                            matchesDate = b.date <= endDate;
                          }

                          return matchesStatus && matchesPayment && matchesDate;
                        })
                      : bookings).map((booking) => (
                      <BookingRow 
                        key={booking.id} 
                        booking={booking} 
                        profile={profile} 
                        statusColors={statusColors} 
                        paymentStatusColors={paymentStatusColors}
                        isAdmin={isAdmin} 
                        onPayClick={() => setSelectedBookingForPayment(booking)}
                        onEditClick={() => setSelectedBookingForEdit(booking)}
                      />
                   ))}
                   {bookings.length === 0 && (
                      <div className="text-center py-20 text-neutral-400 font-bold">No results matching your filter.</div>
                   )}
                 </div>
               </motion.div>
            )}

            {activeTab === 'availability' && (
              <motion.div
                key="availability"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-white border border-neutral-100 rounded-[40px] p-8 shadow-sm overflow-hidden"
              >
                <AvailabilityCalendar 
                  bookings={bookings} 
                  onSelectSlot={(date, time) => {
                    if (!isAdmin) {
                      setPreFilledBooking({ date, time });
                      setShowBookingModal(true);
                    }
                  }}
                />
              </motion.div>
            )}

            {activeTab === 'settings' && (
              <motion.div
                key="settings"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="max-w-2xl mx-auto w-full"
              >
                <div className="bg-white border border-neutral-100 rounded-[40px] p-10 shadow-sm">
                  <h2 className="text-2xl font-black text-neutral-900 mb-8 font-display tracking-tight text-center">Profile Settings</h2>
                  
                  <div className="space-y-6">
                    <div className="flex flex-col items-center mb-10">
                      <div className="w-24 h-24 rounded-full bg-petrol-100 flex items-center justify-center text-petrol-700 text-3xl font-black mb-4 border-4 border-white shadow-xl">
                        {profile.displayName?.charAt(0) || profile.email.charAt(0)}
                      </div>
                      <p className="text-sm font-bold text-neutral-400 uppercase tracking-widest">{profile.email}</p>
                    </div>

                    <div className="space-y-2">
                       <label className="text-xs font-black text-neutral-400 uppercase tracking-widest ml-4">Display Name</label>
                       <input 
                         type="text" 
                         value={newDisplayName}
                         onChange={(e) => setNewDisplayName(e.target.value)}
                         className="w-full px-6 py-4 bg-neutral-50 border border-neutral-100 rounded-3xl outline-none focus:border-petrol-500 transition-all font-bold text-neutral-900"
                         placeholder="Enter your name"
                       />
                    </div>

                    <button 
                      onClick={handleUpdateProfile}
                      disabled={updatingProfile || newDisplayName === profile.displayName}
                      className="w-full py-5 bg-neutral-900 text-white rounded-[24px] font-black hover:bg-petrol-700 transition-all shadow-xl shadow-neutral-900/10 disabled:opacity-50 disabled:hover:bg-neutral-900 mt-4"
                    >
                      {updatingProfile ? 'Saving Changes...' : 'Save Profile'}
                    </button>
                    
                    {saveSuccess && (
                      <p className="text-center text-petrol-600 font-bold text-sm mt-4">Profile updated successfully!</p>
                    )}
                  </div>
                </div>
              </motion.div>
            )}

            {activeTab === 'support' && isAdmin && (
              <motion.div
                key="support"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
              >
                <AdminSupportCenter 
                  profile={profile} 
                  initialTicketId={selectedSupportTicketId} 
                  onClearInitialId={() => setSelectedSupportTicketId(null)}
                />
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </main>

      {/* Floating Chat Support for Users */}
      {!isAdmin && <SupportChatFloating userProfile={profile} />}

      {/* Booking Modal */}
      <AnimatePresence>
        {showBookingModal && (
          <BookingModal 
            onClose={() => {
              setShowBookingModal(false);
              setPreFilledBooking(null);
            }} 
            userProfile={profile} 
            existingBookings={bookings}
            preFilled={preFilledBooking}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {selectedBookingForEdit && (
          <BookingModal 
            bookingToEdit={selectedBookingForEdit}
            onClose={() => setSelectedBookingForEdit(null)} 
            userProfile={profile} 
            existingBookings={bookings}
          />
        )}
      </AnimatePresence>

      {/* Payment Modal */}
      <AnimatePresence>
        {selectedBookingForPayment && (
          <PaymentModal 
            booking={selectedBookingForPayment}
            onClose={() => setSelectedBookingForPayment(null)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

function AvailabilityCalendar({ bookings, onSelectSlot }: { bookings: Booking[], onSelectSlot: (date: string, time: string) => void }) {
  const [currentWeekStart, setCurrentWeekStart] = useState(startOfWeek(new Date(), { weekStartsOn: 1 }));
  
  const days = Array.from({ length: 7 }, (_, i) => addDays(currentWeekStart, i));
  const hourSlots = Array.from({ length: 14 }, (_, i) => `${i + 7}:00`);

  const nextWeek = () => setCurrentWeekStart(addWeeks(currentWeekStart, 1));
  const prevWeek = () => setCurrentWeekStart(subWeeks(currentWeekStart, 1));
  const resetToToday = () => setCurrentWeekStart(startOfWeek(new Date(), { weekStartsOn: 1 }));

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-neutral-50 p-6 rounded-[32px] border border-neutral-100">
        <div className="flex items-center gap-4">
          <button 
            onClick={prevWeek}
            className="p-3 bg-white border border-neutral-200 rounded-2xl text-neutral-500 hover:bg-neutral-100 transition-all font-bold"
          >
            <ChevronLeftIcon size={18} />
          </button>
          <div className="text-center sm:text-left">
            <h3 className="text-lg font-black text-neutral-900 tracking-tight font-display">
              {format(days[0], 'MMM d')} — {format(days[6], 'MMM d, yyyy')}
            </h3>
            <p className="text-[10px] font-black text-neutral-400 uppercase tracking-widest mt-1">Pitch Availability Schedule</p>
          </div>
          <button 
            onClick={nextWeek}
            className="p-3 bg-white border border-neutral-200 rounded-2xl text-neutral-500 hover:bg-neutral-100 transition-all font-bold"
          >
            <ChevronRight size={18} />
          </button>
        </div>
        <button 
          onClick={resetToToday}
          className="px-6 py-3 bg-white border border-neutral-200 rounded-2xl text-xs font-black text-neutral-600 hover:bg-neutral-100 transition-all uppercase tracking-widest"
        >
          Today
        </button>
      </div>

      <div className="overflow-x-auto">
        <div className="min-w-[1000px]">
          <div className="grid grid-cols-8 gap-4 mb-6">
            <div className="p-4 flex flex-col justify-end">
               <span className="text-[10px] font-black text-neutral-300 uppercase tracking-widest">Time Slot</span>
            </div>
            {days.map(day => {
              const dateStr = format(day, 'yyyy-MM-dd');
              const isToday = isSameDay(day, new Date());
              return (
                <div key={dateStr} className={`p-4 rounded-3xl text-center border transition-all ${isToday ? 'bg-petrol-700 text-white border-petrol-700 shadow-lg shadow-petrol-700/20' : 'bg-white border-neutral-100 text-neutral-900'}`}>
                  <span className={`block text-[10px] font-black uppercase tracking-widest leading-none mb-1 ${isToday ? 'text-petrol-100/60' : 'text-neutral-400'}`}>
                    {format(day, 'EEE')}
                  </span>
                  <span className="text-xl font-black leading-none">
                    {format(day, 'd')}
                  </span>
                </div>
              );
            })}
          </div>

          <div className="space-y-4">
            {hourSlots.map(time => (
              <div key={time} className="grid grid-cols-8 gap-4 items-stretch">
                <div className="flex items-center justify-end pr-4 text-xs font-black text-neutral-400 uppercase tabular-nums">
                  {time}
                </div>
                {days.map(day => {
                  const dateStr = format(day, 'yyyy-MM-dd');
                  const dayBookings = bookings
                    .filter(b => b.date === dateStr && b.time === time && (b.status === 'approved' || b.status === 'pending'));
                  
                  const allAvailable = dayBookings.length === 0;

                  return (
                    <button
                      key={`${dateStr}-${time}`}
                      onClick={() => onSelectSlot(dateStr, time)}
                      className={`min-h-[60px] p-2 rounded-2xl border-2 transition-all group relative overflow-hidden flex flex-col gap-1 items-start ${
                        allAvailable 
                          ? 'border-neutral-50 bg-neutral-50/20 hover:border-petrol-200 hover:bg-petrol-50' 
                          : 'border-rose-50 bg-rose-50/20 cursor-default'
                      }`}
                    >
                      {allAvailable ? (
                        <div className="flex items-center gap-1.5 p-1">
                          <div className="w-1.5 h-1.5 rounded-full bg-petrol-500 opacity-20 group-hover:opacity-100"></div>
                          <span className="text-[9px] font-black text-petrol-700 opacity-20 group-hover:opacity-100 uppercase tracking-tight">Free</span>
                        </div>
                      ) : (
                        <div className="w-full space-y-1">
                          {dayBookings.map((b, i) => (
                             <div 
                               key={i} 
                               className={`text-[9px] font-bold truncate uppercase leading-tight px-2 py-1 rounded-lg w-full flex items-center justify-between ${
                                 b.status === 'approved' ? 'bg-petrol-100 text-petrol-700' : 'bg-amber-100 text-amber-700'
                               }`}
                             >
                               <span className="truncate">{b.pitchName.split(' ')[0]}</span>
                               {b.status === 'pending' && <Clock size={8} />}
                             </div>
                          ))}
                        </div>
                      )}
                      
                      {/* Tooltip on hover if booked */}
                      {!allAvailable && (
                        <div className="absolute inset-0 bg-neutral-900/95 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center p-2 text-center pointer-events-none z-10">
                           <span className="text-[10px] font-black text-white uppercase tracking-widest mb-1">Reserved</span>
                           <span className="text-[8px] font-bold text-neutral-400">{dayBookings.length} session(s)</span>
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function NavItem({ icon: Icon, label, active, onClick, badge }: any) {
  return (
    <button 
      onClick={onClick}
      className={`w-full flex items-center justify-between p-3.5 rounded-2xl transition-all duration-300 group ${
        active 
          ? 'bg-petrol-700 text-white shadow-lg shadow-petrol-700/20' 
          : 'text-neutral-500 hover:bg-neutral-100 hover:text-neutral-900'
      }`}
    >
      <div className="flex items-center gap-3">
        <Icon size={20} className={active ? '' : 'group-hover:scale-110 transition-transform'} />
        <span className="font-bold text-sm tracking-tight">{label}</span>
      </div>
      {badge !== undefined && badge > 0 && (
        <span className={`text-[10px] font-black px-2 py-0.5 rounded-full ${active ? 'bg-white/20 text-white' : 'bg-rose-500 text-white animate-pulse'}`}>
          {badge}
        </span>
      )}
    </button>
  );
}

function StatCard({ label, value, icon: Icon, color, urgent, onClick }: { label: string, value: string | number, icon: any, color: string, urgent?: boolean, onClick?: () => void }) {
  return (
    <div 
      onClick={onClick}
      className={`bg-white p-7 rounded-[32px] border border-neutral-100 shadow-sm hover:shadow-md transition-all relative overflow-hidden group ${urgent ? 'ring-1 ring-rose-500/20' : ''} ${onClick ? 'cursor-pointer hover:border-petrol-200' : ''}`}
    >
      <div className={`p-3 bg-neutral-50 rounded-2xl w-fit mb-5 transition-transform group-hover:scale-110 duration-300 ${color}`}>
        <Icon size={22} />
      </div>
      <p className="text-3xl font-black text-neutral-900 tracking-tighter font-display">{value}</p>
      <p className="text-xs font-bold text-neutral-400 uppercase tracking-widest mt-1.5">{label}</p>
      {urgent && (
        <div className="absolute top-6 right-6">
          <div className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-pulse shadow-[0_0_8px_rgba(244,63,94,0.6)]" />
        </div>
      )}
    </div>
  );
}

function PitchStat({ label, capacity, status, warning }: any) {
  return (
    <div className="flex items-center justify-between p-3 bg-neutral-50 rounded-2xl border border-transparent hover:border-petrol-100 transition-all">
      <div>
        <span className="text-xs font-bold text-neutral-900 block">{label}</span>
        <span className="text-[10px] text-neutral-400 font-medium">Cap: {capacity}</span>
      </div>
      <span className={`text-[9px] font-black uppercase px-2 py-1 rounded-full ${warning ? 'bg-rose-50 text-rose-500' : 'bg-petrol-50 text-petrol-500'}`}>
        {status}
      </span>
    </div>
  );
}

function BookingRow({ booking, statusColors, paymentStatusColors, isAdmin, onPayClick, onEditClick }: any) {
  const [updating, setUpdating] = useState(false);
  const [showReceipt, setShowReceipt] = useState(false);
  const [showCancelConfirm, setShowCancelConfirm] = useState(false);
  const [showReasonModal, setShowReasonModal] = useState(false);
  const [adminNotes, setAdminNotes] = useState('');
  const [pendingStatus, setPendingStatus] = useState<BookingStatus | null>(null);

  const canEdit = !isAdmin && booking.status === 'pending';

  const handleAction = async (status: BookingStatus, notes?: string) => {
    setUpdating(true);
    const path = `bookings/${booking.id}`;
    try {
      const updateData: any = {
        status,
        updatedAt: serverTimestamp()
      };

      if (notes) {
        updateData.adminNotes = notes;
      }

      await updateDoc(doc(db, 'bookings', booking.id), updateData);

      // Notify user about status update
      const emailData = {
        email: booking.userEmail || booking.email,
        userName: booking.userName,
        pitchName: booking.pitchName,
        date: booking.date,
        time: booking.time,
        status: status,
        adminNotes: notes || ''
      };

      if (emailData.email) {
        fetch('/api/notify-user-booking-status', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(emailData)
        }).catch(err => console.error("Status notification API failed:", err));
      }

      // Notify admin if a user cancels
      if (!isAdmin && status === 'cancelled') {
        fetch('/api/notify-admin-update', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            userName: booking.userName,
            userEmail: booking.userEmail,
            pitchName: booking.pitchName,
            date: booking.date,
            time: booking.time,
            bookingReason: 'User initiated cancellation',
            oldDetails: {
              pitch: booking.pitchName,
              date: booking.date,
              time: booking.time
            }
          })
        }).catch(err => console.error("Admin cancellation notification failed:", err));
      }

      setShowReasonModal(false);
      setAdminNotes('');
      if (status === 'cancelled') {
        setShowCancelConfirm(false);
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    } finally {
      setUpdating(false);
    }
  };

  const openReasonModal = (status: BookingStatus) => {
    setPendingStatus(status);
    setShowReasonModal(true);
  };

  const verifyPayment = async (status: 'paid' | 'unpaid') => {
    setUpdating(true);
    const path = `bookings/${booking.id}`;
    try {
      await updateDoc(doc(db, 'bookings', booking.id), {
        paymentStatus: status,
        updatedAt: serverTimestamp()
      });

      // Notify user about payment status update
      const emailData = {
        email: booking.userEmail || booking.email,
        userName: booking.userName,
        pitchName: booking.pitchName,
        amount: booking.amount,
        status: status
      };

      if (emailData.email) {
        fetch('/api/notify-user-payment-status', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(emailData)
        }).catch(err => console.error("User payment notification failed:", err));
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    } finally {
      setUpdating(false);
    }
  };

  return (
    <div className="bg-white p-6 rounded-[32px] border border-neutral-100 flex flex-col sm:flex-row sm:items-center gap-6 group hover:border-petrol-100 transition-all shadow-sm">
      <div className={`flex-shrink-0 w-14 h-14 rounded-2xl flex items-center justify-center text-white shadow-lg ${PITCH_CONFIG[booking.pitchName as keyof typeof PITCH_CONFIG]?.color || 'bg-neutral-800'}`}>
        <MapPin size={24} />
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex flex-wrap items-center gap-2 mb-2">
          <h4 className="font-black text-neutral-900 text-lg truncate">{booking.pitchName}</h4>
          <span className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-full border ${statusColors[booking.status as BookingStatus]}`}>
            {booking.status}
          </span>
          <span className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-full ${paymentStatusColors[booking.paymentStatus as PaymentStatus]}`}>
            {booking.paymentStatus.replace('_', ' ')}
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-sm text-neutral-500 font-medium">
          <div className="flex items-center gap-1.5"><Clock size={16} className="text-neutral-400" /> {booking.date} @ {booking.time}</div>
          <div className="flex items-center gap-1.5"><CreditCard size={16} className="text-neutral-400" /> KES {booking.amount.toLocaleString()}</div>
          {isAdmin && <div className="flex items-center gap-1.5"><Users size={16} className="text-neutral-400" /> {booking.userName}</div>}
        </div>
        {booking.bookingReason && (
          <div className="mt-3 p-3 bg-petrol-50/30 rounded-2xl border border-petrol-100/30">
            <p className="text-[10px] font-black text-petrol-600/60 uppercase tracking-widest mb-0.5">Reservation Purpose</p>
            <p className="text-sm text-neutral-700 italic">"{booking.bookingReason}"</p>
          </div>
        )}
        {booking.adminNotes && (
          <div className="mt-3 p-3 bg-neutral-50 rounded-2xl border border-neutral-100 flex items-start gap-3">
             <AlertCircle size={14} className="text-neutral-400 mt-1 flex-shrink-0" />
             <div>
               <p className="text-[10px] font-black text-neutral-400 uppercase tracking-widest leading-none mb-1">Notice from Stadium Management</p>
               <p className="text-xs text-neutral-600 font-medium leading-relaxed">{booking.adminNotes}</p>
             </div>
          </div>
        )}
      </div>
      
      <div className="flex items-center gap-3">
        {isAdmin ? (
          <>
            {booking.receiptUrl && (
              <button 
                onClick={() => setShowReceipt(!showReceipt)}
                className="flex items-center gap-2 px-4 py-2 bg-neutral-100 text-neutral-600 rounded-xl hover:bg-neutral-200 transition-all font-bold text-xs"
              >
                <ImageIcon size={14} /> Receipt
              </button>
            )}
            
            {booking.status === 'pending' && (
              <div className="flex gap-2">
                <button 
                  disabled={updating}
                  onClick={() => handleAction('approved')}
                  className="flex items-center gap-2 px-4 py-2 bg-petrol-700 text-white rounded-xl hover:bg-petrol-800 transition-all shadow-sm font-bold text-xs"
                >
                  <CheckCircle size={14} /> Approve
                </button>
                <button 
                  disabled={updating}
                  onClick={() => openReasonModal('rejected')}
                  className="flex items-center gap-2 px-4 py-2 bg-rose-50 text-rose-700 rounded-xl hover:bg-rose-100 transition-all font-bold text-xs"
                >
                  <XCircle size={14} /> Reject
                </button>
              </div>
            )}

            {booking.paymentStatus === 'pending_verification' && (
              <div className="flex gap-2">
                <button 
                  disabled={updating}
                  onClick={() => verifyPayment('paid')}
                  className="px-4 py-2 bg-petrol-700 text-white rounded-xl hover:bg-petrol-800 transition-all shadow-sm font-bold text-xs"
                >
                  Verify Payment
                </button>
                <button 
                  disabled={updating}
                  onClick={() => verifyPayment('unpaid')}
                  className="px-4 py-2 bg-rose-50 text-rose-600 rounded-xl hover:bg-rose-100 transition-all shadow-sm font-bold text-xs"
                >
                  Reject Receipt
                </button>
              </div>
            )}

            {isAdmin && booking.status === 'approved' && (
              <button 
                disabled={updating}
                onClick={() => openReasonModal('cancelled')}
                className="flex items-center gap-2 px-4 py-2 text-rose-600 hover:bg-rose-50 rounded-xl transition-all font-bold text-xs"
              >
                <XCircle size={14} /> Cancel Booking
              </button>
            )}
          </>
        ) : (
          <div className="flex items-center gap-3">
            {booking.status === 'pending' && (
              <div className="flex gap-2">
                <button
                  onClick={onEditClick}
                  className="flex items-center gap-2 px-3 py-2 text-neutral-600 hover:bg-neutral-50 rounded-xl transition-all font-bold text-xs"
                >
                  <Calendar size={14} /> Edit
                </button>
                <button
                  onClick={() => setShowCancelConfirm(true)}
                  className="flex items-center gap-2 px-3 py-2 text-rose-600 hover:bg-rose-50 rounded-xl transition-all font-bold text-xs"
                >
                  <Trash2 size={14} /> Cancel
                </button>
              </div>
            )}
            {booking.paymentStatus === 'unpaid' && booking.status !== 'cancelled' && (
              <button 
                onClick={onPayClick}
                className="flex items-center gap-2 px-5 py-2.5 bg-neutral-900 text-white rounded-xl hover:bg-petrol-700 transition-all font-bold text-sm shadow-lg shadow-neutral-900/10"
              >
                <Upload size={16} /> Submit Receipt
              </button>
            )}
            {booking.paymentStatus === 'pending_verification' && (
              <div className="flex items-center gap-2 text-indigo-600 font-bold text-xs bg-indigo-50 px-3 py-2 rounded-xl">
                 <Clock size={14} /> Verifying...
              </div>
            )}
          </div>
        )}
      </div>

      {/* Admin Reason Modal */}
      <AnimatePresence>
        {showReasonModal && (
          <div className="fixed inset-0 z-[210] flex items-center justify-center p-6 bg-neutral-900/80 backdrop-blur-sm">
            <motion.div 
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="bg-white p-8 rounded-[40px] max-w-md w-full"
            >
              <div className="w-16 h-16 bg-neutral-50 text-neutral-900 rounded-full flex items-center justify-center mx-auto mb-6">
                <AlertCircle size={32} />
              </div>
              <h3 className="text-xl font-bold mb-2 text-center uppercase tracking-tight">
                {pendingStatus === 'rejected' ? 'Rejection Reason' : 'Cancellation Reason'}
              </h3>
              <p className="text-neutral-500 text-sm mb-6 text-center">
                Please provide a brief explanation for the user regarding this {pendingStatus === 'rejected' ? 'rejection' : 'cancellation'}.
              </p>
              
              <div className="space-y-4">
                <textarea
                  value={adminNotes}
                  onChange={(e) => setAdminNotes(e.target.value)}
                  placeholder="e.g. Technical maintenance, double booking error, etc."
                  className="w-full h-32 p-4 bg-neutral-50 border border-neutral-100 rounded-2xl outline-none focus:border-petrol-500 transition-all font-medium text-sm resize-none"
                />
                
                <div className="flex gap-3">
                  <button 
                    disabled={updating}
                    onClick={() => { setShowReasonModal(false); setAdminNotes(''); }}
                    className="flex-1 py-3 text-neutral-500 font-bold hover:bg-neutral-50 rounded-2xl transition-all"
                  >
                    Cancel
                  </button>
                  <button 
                    disabled={updating || !adminNotes.trim()}
                    onClick={() => pendingStatus && handleAction(pendingStatus, adminNotes)}
                    className={`flex-1 py-3 text-white font-bold rounded-2xl transition-all shadow-lg disabled:opacity-50 ${
                      pendingStatus === 'rejected' ? 'bg-rose-600 hover:bg-rose-700 shadow-rose-600/20' : 'bg-neutral-900 hover:bg-neutral-800 shadow-neutral-900/20'
                    }`}
                  >
                    {updating ? 'Processing...' : `Confirm ${pendingStatus}`}
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Cancel Confirmation */}
      <AnimatePresence>
        {showCancelConfirm && (
          <div className="fixed inset-0 z-[200] flex items-center justify-center p-6 bg-neutral-900/80 backdrop-blur-sm">
            <motion.div 
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="bg-white p-8 rounded-[40px] max-w-sm w-full text-center"
            >
              <div className="w-16 h-16 bg-rose-50 text-rose-600 rounded-full flex items-center justify-center mx-auto mb-6">
                <AlertCircle size={32} />
              </div>
              <h3 className="text-xl font-bold mb-2">Cancel Booking?</h3>
              <p className="text-neutral-500 text-sm mb-8">Are you sure you want to cancel your reservation for {booking.pitchName}? This action cannot be undone.</p>
              <div className="flex gap-3">
                <button 
                  onClick={() => setShowCancelConfirm(false)}
                  className="flex-1 py-3 text-neutral-500 font-bold hover:bg-neutral-50 rounded-2xl transition-all"
                >
                  Go Back
                </button>
                <button 
                  disabled={updating}
                  onClick={() => handleAction('cancelled')}
                  className="flex-1 py-3 bg-rose-600 text-white font-bold rounded-2xl hover:bg-rose-700 transition-all shadow-lg shadow-rose-600/20 disabled:opacity-50"
                >
                  {updating ? 'Cancelling...' : 'Confirm'}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Receipt Viewer Overlay */}
      <AnimatePresence>
        {showReceipt && booking.receiptUrl && (
          <div className="fixed inset-0 z-[200] flex items-center justify-center p-6 bg-neutral-900/80 backdrop-blur-sm">
            <motion.div 
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="bg-white p-8 rounded-[40px] max-w-2xl w-full relative"
            >
              <button onClick={() => setShowReceipt(false)} className="absolute top-6 right-6 p-2 text-neutral-400 hover:text-neutral-900"><XCircle size={24} /></button>
              <h3 className="text-xl font-bold mb-6">Payment Proof - {booking.userName}</h3>
              <div className="aspect-video bg-neutral-100 rounded-3xl overflow-hidden mb-6">
                <img src={booking.receiptUrl} alt="Receipt" className="w-full h-full object-contain" />
              </div>
              <div className="flex gap-4">
                <button 
                  onClick={() => { verifyPayment('paid'); setShowReceipt(false); }}
                  className="flex-1 py-4 bg-petrol-700 text-white rounded-2xl font-bold hover:bg-petrol-800"
                >
                  Confirm as Paid
                </button>
                <a href={booking.receiptUrl} target="_blank" rel="noreferrer" className="flex items-center justify-center p-4 bg-neutral-100 text-neutral-600 rounded-2xl">
                  <ExternalLink size={20} />
                </a>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

function BookingModal({ onClose, userProfile, existingBookings, preFilled, bookingToEdit }: any) {
  const [pitch, setPitch] = useState(bookingToEdit?.pitchName || 'Main Stadium Pitch');
  const [date, setDate] = useState(bookingToEdit?.date || preFilled?.date || '');
  const [time, setTime] = useState(bookingToEdit?.time || preFilled?.time || '');
  const [bookingReason, setBookingReason] = useState(bookingToEdit?.bookingReason || '');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const hourSlots = Array.from({ length: 14 }, (_, i) => `${i + 7}:00`);

  const isSlotBooked = (d: string, t: string, p: string) => {
    return existingBookings.some((b: Booking) => 
      b.id !== bookingToEdit?.id && b.date === d && b.time === t && b.pitchName === p && (b.status === 'approved' || b.status === 'pending')
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!date || !time) {
      setError('Please select both date and time.');
      return;
    }

    if (isSlotBooked(date, time, pitch)) {
      setError('This slot is already reserved. Please choose another time.');
      return;
    }

    setLoading(true);
    
    try {
      if (bookingToEdit) {
        await updateDoc(doc(db, 'bookings', bookingToEdit.id), {
          pitchName: pitch,
          date,
          time,
          bookingReason,
          amount: PITCH_CONFIG[pitch as keyof typeof PITCH_CONFIG]?.price || 3000,
          updatedAt: serverTimestamp()
        });

        // Notify admin about update
        fetch('/api/notify-admin-update', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            userName: userProfile.displayName || userProfile.email,
            userEmail: userProfile.email,
            pitchName: pitch,
            date,
            time,
            bookingReason,
            oldDetails: {
              pitch: bookingToEdit.pitchName,
              date: bookingToEdit.date,
              time: bookingToEdit.time
            }
          })
        }).catch(err => console.error("Admin update notification failed:", err));

      } else {
        const path = 'bookings';
        await addDoc(collection(db, path), {
          userId: userProfile.uid,
          userName: userProfile.displayName || userProfile.email,
          userEmail: userProfile.email,
          pitchName: pitch,
          date,
          time,
          bookingReason,
          amount: PITCH_CONFIG[pitch as keyof typeof PITCH_CONFIG]?.price || 3000,
          status: 'pending',
          paymentStatus: 'unpaid',
          createdAt: serverTimestamp()
        });

        // Notify admin about new booking
        fetch('/api/notify-admin-booking', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            userName: userProfile.displayName || userProfile.email,
            userEmail: userProfile.email,
            pitchName: pitch,
            date,
            time,
            bookingReason
          })
        }).catch(err => console.error("Admin notification failed:", err));

        // Notify user about booking received (Pending)
        fetch('/api/notify-user-booking-status', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email: userProfile.email,
            userName: userProfile.displayName || userProfile.email,
            pitchName: pitch,
            date,
            time,
            status: 'pending'
          })
        }).catch(err => console.error("User pending notification failed:", err));
      }

      onClose();
    } catch (err: any) {
      handleFirestoreError(err, OperationType.WRITE, 'bookings');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-6">
      <motion.div 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="absolute inset-0 bg-neutral-900/60 backdrop-blur-sm"
      />
      <motion.div 
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 20 }}
        className="relative bg-white w-full max-w-2xl rounded-[40px] shadow-2xl overflow-hidden"
      >
        <div className="bg-petrol-700 p-8 text-white relative">
           <button onClick={onClose} className="absolute top-8 right-8 text-white/60 hover:text-white transition-colors"><XCircle size={24} /></button>
           <h2 className="text-3xl font-black mb-1 font-display tracking-tight">{bookingToEdit ? 'Edit Your Request' : 'Reserve Your Space'}</h2>
           <p className="text-petrol-100/80 font-medium">{bookingToEdit ? 'Update your booking details below.' : 'Review pricing and choose your exclusive session.'}</p>
        </div>

        <div className="p-10">
          {error && (
            <div className="mb-6 p-4 bg-rose-50 text-rose-600 rounded-2xl flex items-center gap-3 text-sm font-bold border border-rose-100 animate-shake">
              <AlertCircle size={20} /> {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-8">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div className="space-y-6">
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-neutral-400 uppercase tracking-widest px-1">1. Select Pitch</label>
                  <div className="grid grid-cols-1 gap-2">
                    {Object.entries(PITCH_CONFIG).map(([name, config]) => (
                      <button 
                        key={name}
                        type="button"
                        onClick={() => setPitch(name)}
                        className={`flex items-center justify-between p-4 rounded-2xl border-2 transition-all ${pitch === name ? 'border-petrol-600 bg-petrol-50/50' : 'border-neutral-100 hover:border-neutral-200'}`}
                      >
                        <div className="flex items-center gap-3">
                          <div className={`w-3 h-3 rounded-full ${config.color}`}></div>
                          <span className="text-sm font-bold text-neutral-900">{name}</span>
                        </div>
                        <span className="text-xs font-black text-petrol-700">KES {config.price.toLocaleString()}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] font-black text-neutral-400 uppercase tracking-widest px-1">2. Pick Date</label>
                  <input 
                    type="date" 
                    required
                    min={new Date().toISOString().split('T')[0]}
                    value={date}
                    onChange={e => setDate(e.target.value)}
                    className="w-full px-5 py-4 bg-neutral-50 border border-neutral-100 rounded-2xl outline-none focus:border-petrol-500 transition-all font-bold text-neutral-800" 
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-[10px] font-black text-neutral-400 uppercase tracking-widest px-1">3. Select Time Slot {date && '(Showing Available)'}</label>
                {!date ? (
                  <div className="h-[300px] flex items-center justify-center bg-neutral-50 rounded-[32px] border-2 border-dashed border-neutral-100 text-neutral-300 text-sm font-bold italic">
                    Select a date first
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-2 h-[300px] overflow-y-auto pr-2 custom-scrollbar">
                    {hourSlots.map(slot => {
                      const booked = isSlotBooked(date, slot, pitch);
                      return (
                        <button 
                          key={slot}
                          type="button"
                          disabled={booked}
                          onClick={() => setTime(slot)}
                          className={`p-4 rounded-2xl border-2 transition-all text-sm font-bold flex flex-col items-center justify-center gap-1 ${
                            booked ? 'bg-neutral-100 border-neutral-100 text-neutral-300 cursor-not-allowed' :
                            time === slot ? 'border-petrol-600 bg-petrol-600 text-white shadow-lg' :
                            'border-neutral-50 bg-neutral-50 text-neutral-900 hover:border-petrol-200'
                          }`}
                        >
                          {slot}
                          <span className="text-[9px] uppercase tracking-tighter opacity-70">
                            {booked ? 'Booked' : 'Available'}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-[10px] font-black text-neutral-400 uppercase tracking-widest px-1">4. Booking Notes (Optional)</label>
              <textarea 
                placeholder="Briefly describe the purpose of your booking (e.g., school match, corporate team building, personal practice)..." 
                value={bookingReason}
                onChange={e => setBookingReason(e.target.value)}
                rows={2}
                className="w-full px-5 py-4 bg-neutral-50 border border-neutral-100 rounded-[32px] outline-none focus:border-petrol-500 transition-all font-medium text-neutral-800 text-sm resize-none" 
              />
            </div>

            <div className="pt-4 flex items-center justify-between">
              <div>
                <p className="text-[10px] uppercase tracking-widest font-black text-neutral-400">Estimated Total</p>
                <p className="text-3xl font-black text-neutral-900 tracking-tighter font-display">KES {PITCH_CONFIG[pitch as keyof typeof PITCH_CONFIG].price.toLocaleString()}</p>
              </div>
              <div className="flex gap-3">
                <button 
                  type="submit"
                  disabled={loading}
                  className="px-10 py-5 bg-neutral-900 text-white rounded-3xl font-black text-lg hover:bg-petrol-700 transition-all shadow-xl shadow-neutral-900/20 disabled:opacity-50"
                >
                  {loading ? 'Processing...' : (bookingToEdit ? 'Update Booking' : 'Secure Slot')}
                </button>
              </div>
            </div>
          </form>
        </div>
      </motion.div>
    </div>
  );
}

function PaymentModal({ booking, onClose }: any) {
  const [loading, setLoading] = useState(false);
  const [url, setUrl] = useState('');
  const [step, setStep] = useState(1);

  const handleSubmit = async () => {
    if (!url) return;
    setLoading(true);
    const path = `bookings/${booking.id}`;
    try {
      await updateDoc(doc(db, 'bookings', booking.id), {
        receiptUrl: url,
        paymentStatus: 'pending_verification',
        updatedAt: serverTimestamp()
      });

      // Notify admin about payment verification
      fetch('/api/notify-admin-payment', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userName: booking.userName,
          userEmail: booking.userEmail,
          pitchName: booking.pitchName,
          amount: booking.amount,
          receiptUrl: url
        })
      }).catch(err => console.error("Admin payment notification failed:", err));

      onClose();
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    } finally {
      setLoading(false);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      // In this environment we'll simulate the upload by using a data URL if small,
      // or just a mock URL for larger files as we don't have Firebase Storage ready
      const reader = new FileReader();
      reader.onloadend = () => {
        // We'll use this data URL as the receiptUrl for the prototype
        setUrl(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-neutral-900/60 backdrop-blur-md">
       <motion.div 
         initial={{ opacity: 0, y: 100 }}
         animate={{ opacity: 1, y: 0 }}
         exit={{ opacity: 0, y: 100 }}
         className="bg-white w-full max-w-xl rounded-[40px] shadow-2xl relative overflow-hidden"
       >
         <div className="w-full h-1.5 bg-neutral-100 overflow-hidden">
            <motion.div 
              initial={{ width: '33.33%' }}
              animate={{ width: step === 1 ? '33.33%' : step === 2 ? '66.66%' : '100%' }}
              className="h-full bg-petrol-600"
            />
         </div>

         <div className="p-10">
           <div className="flex justify-between items-start mb-8">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-petrol-50 rounded-2xl flex items-center justify-center text-petrol-700">
                  <CreditCard size={28} />
                </div>
                <div>
                  <h3 className="text-2xl font-black text-neutral-900 leading-none mb-1">Payment Portal</h3>
                  <p className="text-xs font-bold text-neutral-400 uppercase tracking-widest">Transaction ID: {booking.id.slice(0, 8)}</p>
                </div>
              </div>
              <button onClick={onClose} className="p-2 text-neutral-300 hover:text-neutral-900"><XCircle size={24} /></button>
           </div>

           <AnimatePresence mode="wait">
             {step === 1 && (
               <motion.div key="step1" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }}>
                 <div className="bg-petrol-50 border border-petrol-100 rounded-3xl p-6 mb-8 text-center">
                    <p className="text-xs font-black text-petrol-700 uppercase tracking-widest mb-1">Total Due</p>
                    <p className="text-4xl font-black text-neutral-900">KES {booking.amount.toLocaleString()}</p>
                 </div>
                 
                 <div className="space-y-4 mb-8">
                    <h4 className="font-black text-sm text-neutral-800">Instructions:</h4>
                    <div className="bg-neutral-50 rounded-2xl p-4 space-y-3">
                      <p className="text-sm font-medium text-neutral-600 flex justify-between">1. Pay Bill No: <span className="text-neutral-900 font-black">987654</span></p>
                      <p className="text-sm font-medium text-neutral-600 flex justify-between">2. Account No: <span className="text-neutral-900 font-black">STADIUM-{booking.id.slice(0, 4)}</span></p>
                      <p className="text-sm font-medium text-neutral-600 flex justify-between">3. Enter Amount: <span className="text-neutral-900 font-black">KES {booking.amount}</span></p>
                    </div>
                 </div>

                 <button 
                  onClick={() => setStep(2)}
                  className="w-full py-5 bg-neutral-900 text-white rounded-3xl font-black text-lg hover:bg-petrol-700 transition-all shadow-xl shadow-neutral-900/10"
                 >
                   I Have Paid
                 </button>
               </motion.div>
             )}

             {step === 2 && (
               <motion.div key="step2" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }}>
                  <button onClick={() => setStep(1)} className="flex items-center gap-2 text-neutral-400 hover:text-neutral-900 text-sm font-bold mb-6 transition-colors">
                    <ChevronLeftIcon size={16} /> Back to details
                  </button>
                  <h4 className="text-xl font-black mb-1">Upload Receipt Image</h4>
                  <p className="text-neutral-500 text-sm mb-8">Please upload a screenshot or photo of your transaction confirmation.</p>
                  
                  <div className="space-y-6">
                    <div className="relative group">
                      <input 
                        type="file" 
                        accept="image/*"
                        onChange={handleFileUpload}
                        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                      />
                      <div className={`w-full py-12 border-2 border-dashed rounded-[32px] flex flex-col items-center justify-center transition-all ${url ? 'border-petrol-500 bg-petrol-50' : 'border-neutral-200 bg-neutral-50 group-hover:border-neutral-300'}`}>
                        {url ? (
                          <>
                            <div className="w-12 h-12 bg-petrol-100 text-petrol-600 rounded-full flex items-center justify-center mb-4">
                              <CheckCircle size={28} />
                            </div>
                            <span className="text-petrol-700 font-bold text-sm text-center px-10">Receipt selected successfully!</span>
                            <button onClick={() => setUrl('')} className="mt-2 text-xs font-bold text-neutral-400 hover:text-rose-500">Change image</button>
                          </>
                        ) : (
                          <>
                            <div className="w-12 h-12 bg-white rounded-full flex items-center justify-center text-neutral-300 mb-4 shadow-sm border border-neutral-100">
                              <Upload size={28} />
                            </div>
                            <span className="text-neutral-400 font-bold text-sm">Tap to select receipt</span>
                            <span className="text-[10px] text-neutral-300 uppercase tracking-widest mt-1">PNG, JPG up to 10MB</span>
                          </>
                        )}
                      </div>
                    </div>

                    <div className="space-y-2">
                       <label className="text-[10px] font-black text-neutral-400 uppercase tracking-widest px-1">Or paste Receipt URL</label>
                       <input 
                         type="url" 
                         placeholder="https://..." 
                         value={url && !url.startsWith('data:') ? url : ''}
                         onChange={e => setUrl(e.target.value)}
                         className="w-full px-5 py-4 bg-neutral-50 border border-neutral-100 rounded-2xl outline-none focus:border-petrol-500 transition-all font-bold text-neutral-800" 
                       />
                    </div>

                    <button 
                      onClick={handleSubmit}
                      disabled={loading || !url}
                      className="w-full py-5 bg-petrol-700 text-white rounded-3xl font-black text-lg hover:bg-petrol-800 transition-all shadow-xl shadow-petrol-700/20 disabled:opacity-50"
                    >
                      {loading ? 'Uploading...' : 'Confirm Submission'}
                    </button>
                  </div>
               </motion.div>
             )}
           </AnimatePresence>
         </div>
       </motion.div>
    </div>
  );
}

function AdminSupportCenter({ profile, initialTicketId, onClearInitialId }: { profile: UserProfile, initialTicketId?: string | null, onClearInitialId?: () => void }) {
  const [tickets, setTickets] = useState<any[]>([]);
  const [selectedTicket, setSelectedTicket] = useState<any>(null);
  const [messages, setMessages] = useState<any[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const q = query(collection(db, 'support_tickets'), orderBy('updatedAt', 'desc'));
    return onSnapshot(q, (snapshot) => {
      const ticketsData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setTickets(ticketsData);
      
      // Handle initial ticket selection from overview
      if (initialTicketId) {
        const found = ticketsData.find(t => t.id === initialTicketId);
        if (found) {
          setSelectedTicket(found);
          onClearInitialId?.();
        }
      }
    }, (err) => handleFirestoreError(err, OperationType.LIST, 'support_tickets'));
  }, [initialTicketId, onClearInitialId]);

  useEffect(() => {
    if (!selectedTicket) return;
    const q = query(collection(db, 'support_tickets', selectedTicket.id, 'messages'), orderBy('timestamp', 'asc'));
    return onSnapshot(q, (snapshot) => {
      setMessages(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    }, (err) => handleFirestoreError(err, OperationType.LIST, `support_tickets/${selectedTicket.id}/messages`));
  }, [selectedTicket]);

  const handleSendMessage = async () => {
    if (!newMessage.trim() || !selectedTicket) return;
    setLoading(true);
    try {
      const messageData = {
        senderId: profile.uid,
        senderName: profile.displayName || profile.email,
        text: newMessage.trim(),
        isAdmin: true,
        timestamp: serverTimestamp()
      };
      
      await addDoc(collection(db, 'support_tickets', selectedTicket.id, 'messages'), messageData);
      await updateDoc(doc(db, 'support_tickets', selectedTicket.id), {
        lastMessage: newMessage.trim(),
        updatedAt: serverTimestamp()
      });
      setNewMessage('');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `support_tickets/${selectedTicket.id}/messages`);
    } finally {
      setLoading(false);
    }
  };

  const resolveTicket = async (ticketId: string) => {
    try {
      await updateDoc(doc(db, 'support_tickets', ticketId), {
        status: 'resolved',
        updatedAt: serverTimestamp()
      });
      if (selectedTicket?.id === ticketId) {
        setSelectedTicket({ ...selectedTicket, status: 'resolved' });
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `support_tickets/${ticketId}`);
    }
  };

  return (
    <div className="flex bg-white border border-neutral-100 rounded-[40px] shadow-sm overflow-hidden h-[700px]">
      <div className="w-1/3 border-r border-neutral-100 flex flex-col">
        <div className="p-6 border-b border-neutral-100">
           <h3 className="text-lg font-black text-neutral-900 tracking-tight">Active Conversations</h3>
           <p className="text-[10px] text-neutral-400 font-bold uppercase tracking-widest mt-1">Real-time Support Academy</p>
        </div>
        <div className="flex-1 overflow-y-auto">
          {tickets.map(ticket => (
            <button 
              key={ticket.id}
              onClick={() => setSelectedTicket(ticket)}
              className={`w-full p-6 text-left border-b border-neutral-50 transition-all hover:bg-neutral-50 flex flex-col gap-1 relative ${selectedTicket?.id === ticket.id ? 'bg-petrol-50 border-petrol-100' : ''}`}
            >
              <div className="flex justify-between items-center">
                <div className="flex flex-col">
                  <span className="font-bold text-neutral-900 text-sm truncate">{ticket.userName}</span>
                  <span className="text-[10px] text-neutral-500 truncate">{ticket.subject || 'Technical Support'}</span>
                </div>
                <span className={`text-[9px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full ${ticket.status === 'active' ? 'bg-petrol-100 text-petrol-700' : 'bg-neutral-100 text-neutral-500'}`}>
                  {ticket.status}
                </span>
              </div>
              <p className="text-xs text-neutral-400 line-clamp-1 mt-1">"{ticket.lastMessage}"</p>
              {ticket.updatedAt && (
                <span className="text-[9px] text-neutral-300 font-bold mt-1">
                  {format(ticket.updatedAt.toDate ? ticket.updatedAt.toDate() : new Date(), 'HH:mm')}
                </span>
              )}
            </button>
          ))}
          {tickets.length === 0 && (
            <div className="p-10 text-center text-neutral-400 text-sm font-bold italic">No active conversations.</div>
          )}
        </div>
      </div>
      
      <div className="flex-1 flex flex-col bg-neutral-50/30">
        {selectedTicket ? (
          <>
            <div className="bg-white p-6 border-b border-neutral-100 flex items-center justify-between">
              <div>
                <h4 className="font-black text-neutral-900 leading-none">{selectedTicket.userName}</h4>
                <p className="text-[10px] text-petrol-600 font-bold uppercase tracking-widest mt-1">{selectedTicket.subject || 'Technical Support'}</p>
              </div>
              {selectedTicket.status === 'active' && (
                <button 
                  onClick={() => resolveTicket(selectedTicket.id)}
                  className="flex items-center gap-2 px-4 py-2 bg-neutral-900 text-white rounded-full text-xs font-bold hover:bg-petrol-700 transition-all"
                >
                  <CheckCircle2 size={14} /> Mark Resolved
                </button>
              )}
            </div>
            
            <div className="flex-1 overflow-y-auto p-8 space-y-4">
              {messages.map((msg, i) => (
                <div key={i} className={`flex flex-col ${msg.isAdmin ? 'items-end' : 'items-start'}`}>
                  <div className={`max-w-[70%] p-4 rounded-3xl text-sm font-medium ${msg.isAdmin ? 'bg-petrol-700 text-white rounded-tr-none' : 'bg-white border border-neutral-100 text-neutral-800 rounded-tl-none shadow-sm'}`}>
                    {msg.text}
                  </div>
                  <span className="text-[9px] text-neutral-300 font-bold mt-1 px-2">
                    {msg.timestamp ? format(msg.timestamp.toDate ? msg.timestamp.toDate() : new Date(), 'HH:mm') : 'Sending...'}
                  </span>
                </div>
              ))}
              <div id="anchor" />
            </div>
            
            <div className="p-6 bg-white border-t border-neutral-100">
               <div className="flex gap-4">
                  <input 
                    type="text" 
                    value={newMessage}
                    onChange={e => setNewMessage(e.target.value)}
                    onKeyDown={e => e.key === 'Enter' && handleSendMessage()}
                    placeholder="Type your response..."
                    disabled={loading || selectedTicket.status === 'resolved'}
                    className="flex-1 bg-neutral-50 border border-neutral-100 rounded-3xl px-6 py-4 outline-none focus:border-petrol-500 transition-all font-medium text-sm"
                  />
                  <button 
                    onClick={handleSendMessage}
                    disabled={loading || !newMessage.trim() || selectedTicket.status === 'resolved'}
                    className="p-4 bg-petrol-700 text-white rounded-2xl hover:bg-petrol-800 transition-all shadow-lg shadow-petrol-700/20 disabled:opacity-50"
                  >
                    <Send size={20} />
                  </button>
               </div>
            </div>
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center p-20 text-center text-neutral-300">
            <div className="w-20 h-20 bg-neutral-50 rounded-full flex items-center justify-center mb-6">
              <MessageSquare size={40} />
            </div>
            <p className="font-black uppercase tracking-widest text-xs">Select a conversation</p>
            <p className="text-sm font-medium mt-2 max-w-xs">Select any ticket from the left to start helping our athletes.</p>
          </div>
        )}
      </div>
    </div>
  );
}

function SupportChatFloating({ userProfile }: { userProfile: UserProfile }) {
  const [isOpen, setIsOpen] = useState(false);
  const [ticket, setTicket] = useState<any>(null);
  const [messages, setMessages] = useState<any[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const q = query(
      collection(db, 'support_tickets'), 
      where('userId', '==', userProfile.uid),
      where('status', '==', 'active'),
      limit(1)
    );
    
    return onSnapshot(q, (snapshot) => {
      if (!snapshot.empty) {
        setTicket({ id: snapshot.docs[0].id, ...snapshot.docs[0].data() });
      } else {
        setTicket(null);
      }
    });
  }, [userProfile.uid]);

  useEffect(() => {
    if (!ticket) {
      setMessages([]);
      return;
    }
    const q = query(collection(db, 'support_tickets', ticket.id, 'messages'), orderBy('timestamp', 'asc'));
    return onSnapshot(q, (snapshot) => {
      setMessages(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    }, (err) => handleFirestoreError(err, OperationType.LIST, `support_tickets/${ticket.id}/messages`));
  }, [ticket]);

  const startAndSend = async () => {
    if (!newMessage.trim()) return;
    setLoading(true);
    try {
      let activeTicket = ticket;
      if (!activeTicket) {
          const ticketRef = await addDoc(collection(db, 'support_tickets'), {
          userId: userProfile.uid,
          userName: userProfile.displayName || userProfile.email,
          subject: newMessage.trim().slice(0, 40) + (newMessage.trim().length > 40 ? '...' : ''),
          status: 'active',
          lastMessage: newMessage.trim(),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp()
        });
        activeTicket = { id: ticketRef.id };
      }

      await addDoc(collection(db, 'support_tickets', activeTicket.id, 'messages'), {
        senderId: userProfile.uid,
        senderName: userProfile.displayName || userProfile.email,
        text: newMessage.trim(),
        isAdmin: false,
        timestamp: serverTimestamp()
      });

      await updateDoc(doc(db, 'support_tickets', activeTicket.id), {
        lastMessage: newMessage.trim(),
        updatedAt: serverTimestamp()
      });
      
      setNewMessage('');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'support_tickets');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed bottom-10 right-10 z-[100] flex flex-col items-end gap-6 pointer-events-none">
      <AnimatePresence>
        {isOpen && (
          <motion.div 
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            className="w-[400px] h-[600px] bg-white rounded-[40px] shadow-2xl border border-neutral-100 flex flex-col overflow-hidden pointer-events-auto"
          >
            <div className="bg-petrol-700 p-8 text-white relative">
               <h3 className="text-2xl font-black font-display tracking-tight leading-none mb-1">Stadium Support</h3>
               <p className="text-petrol-100/70 text-sm font-medium">How can we help your team today?</p>
            </div>
            
            <div className="flex-1 overflow-y-auto p-8 space-y-4 bg-neutral-50/30">
              {messages.length === 0 && (
                <div className="text-center py-20 px-8">
                   <div className="w-16 h-16 bg-white rounded-3xl flex items-center justify-center text-petrol-700 mx-auto mb-6 shadow-sm">
                      <MessageSquare size={32} />
                   </div>
                   <h4 className="font-black text-neutral-900 mb-2">Start a conversation</h4>
                   <p className="text-xs text-neutral-400 font-medium leading-relaxed">Our managers are ready to assist you with pitch bookings, payments, or rescheduled games.</p>
                </div>
              )}
              {messages.map((msg, i) => (
                <div key={i} className={`flex flex-col ${!msg.isAdmin ? 'items-end' : 'items-start'}`}>
                  <div className={`max-w-[85%] p-4 rounded-3xl text-sm font-medium ${!msg.isAdmin ? 'bg-petrol-700 text-white rounded-tr-none' : 'bg-white border border-neutral-100 text-neutral-800 rounded-tl-none shadow-sm'}`}>
                    {msg.text}
                  </div>
                  <span className="text-[9px] text-neutral-300 font-bold mt-1 px-2">
                    {msg.timestamp ? format(msg.timestamp.toDate ? msg.timestamp.toDate() : new Date(), 'HH:mm') : 'Sending...'}
                  </span>
                </div>
              ))}
            </div>
            
            <div className="p-6 bg-white border-t border-neutral-100">
               <div className="flex gap-4">
                  <input 
                    type="text" 
                    value={newMessage}
                    onChange={e => setNewMessage(e.target.value)}
                    onKeyDown={e => e.key === 'Enter' && startAndSend()}
                    placeholder="Describe your issue..."
                    className="flex-1 bg-neutral-50 border border-neutral-100 rounded-3xl px-6 py-4 outline-none focus:border-petrol-500 transition-all font-medium text-sm"
                  />
                  <button 
                    onClick={startAndSend}
                    disabled={loading || !newMessage.trim()}
                    className="p-4 bg-petrol-700 text-white rounded-2xl hover:bg-petrol-800 transition-all shadow-lg shadow-petrol-700/20"
                  >
                    <Send size={20} />
                  </button>
               </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      
      <button 
        onClick={() => setIsOpen(!isOpen)}
        className="w-16 h-16 bg-petrol-700 text-white rounded-full flex items-center justify-center shadow-2xl hover:bg-petrol-800 hover:scale-110 transition-all pointer-events-auto"
      >
        <AnimatePresence mode="wait">
          {isOpen ? (
            <motion.div key="close" initial={{ opacity: 0, rotate: -90 }} animate={{ opacity: 1, rotate: 0 }} exit={{ opacity: 0, rotate: 90 }}>
              <XCircle size={32} />
            </motion.div>
          ) : (
            <motion.div key="open" initial={{ opacity: 0, rotate: 90 }} animate={{ opacity: 1, rotate: 0 }} exit={{ opacity: 0, rotate: -90 }} className="relative">
              <MessageSquare size={32} />
            </motion.div>
          )}
        </AnimatePresence>
      </button>
    </div>
  );
}
