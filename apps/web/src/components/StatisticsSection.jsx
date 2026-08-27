
import React, { useEffect, useState, useRef } from 'react';
import { motion, useInView } from 'framer-motion';
import pb from '@/lib/pocketbaseClient.js';

const AnimatedCounter = ({ value }) => {
  const [count, setCount] = useState(0);
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: "-50px" });

  useEffect(() => {
    if (value === null || value === undefined || !inView) return;
    
    let startTime;
    let animationFrame;
    const duration = 1500; // 1.5 seconds

    const updateCount = (timestamp) => {
      if (!startTime) startTime = timestamp;
      const progress = timestamp - startTime;
      const percentage = Math.min(progress / duration, 1);
      
      // Ease out cubic
      const easeOut = 1 - Math.pow(1 - percentage, 3);
      setCount(Math.floor(value * easeOut));

      if (percentage < 1) {
        animationFrame = requestAnimationFrame(updateCount);
      }
    };

    animationFrame = requestAnimationFrame(updateCount);
    return () => cancelAnimationFrame(animationFrame);
  }, [value, inView]);

  if (value === null || value === undefined) {
    return <span ref={ref}>---</span>;
  }

  return <span ref={ref} className="tabular-nums">{count.toLocaleString('fr-FR')}</span>;
};

const StatisticsSection = () => {
  const [inscrits, setInscrits] = useState(null);
  const [lotsDispo, setLotsDispo] = useState(null);
  const [programmesActifs, setProgrammesActifs] = useState(null);
  const [totalLots, setTotalLots] = useState(null);

  const fetchRegistrations = async () => {
    try {
      const res = await pb.collection('registrations').getList(1, 1, { $autoCancel: false });
      setInscrits(res.totalItems);
    } catch (error) {
      try {
        const fallbackRes = await pb.collection('users').getList(1, 1, {
          filter: 'role = "client" || role = "user"',
          $autoCancel: false
        });
        setInscrits(fallbackRes.totalItems);
      } catch (fallbackError) {
        setInscrits(0);
      }
    }
  };

  const fetchProperties = async () => {
    try {
      const res = await pb.collection('biens').getList(1, 1, { 
        filter: 'statut = "disponible"', 
        $autoCancel: false 
      });
      setLotsDispo(res.totalItems);
    } catch (error) {
      try {
        const fallbackRes = await pb.collection('biens').getList(1, 1, {
          filter: 'statut = "disponible"',
          $autoCancel: false
        });
        setLotsDispo(fallbackRes.totalItems);
      } catch (fallbackError) {
        setLotsDispo(0);
      }
    }
  };

  const fetchPrograms = async () => {
    try {
      const res = await pb.collection('programs').getList(1, 1, {
        $autoCancel: false
      });
      setProgrammesActifs(res.totalItems > 0 ? res.totalItems : 1);
      // Lire le total_lots du premier programme pour la barre de progression
      if (res.items && res.items.length > 0) {
        const prog = res.items[0];
        const tl = Number(prog.total_lots) || Number(prog.nb_lots) || null;
        setTotalLots(tl);
      }
    } catch (error) {
      setProgrammesActifs(1);
    }
  };

  useEffect(() => {
    let isMounted = true;

    // Chargement initial
    Promise.all([fetchRegistrations(), fetchProperties(), fetchPrograms()]);

    // Subscription registrations → màj compteur inscrits
    pb.collection('registrations').subscribe('*', () => {
      if (isMounted) fetchRegistrations();
    }).catch(() => {});

    // Subscription biens → màj compteur lots disponibles
    pb.collection('biens').subscribe('*', () => {
      if (isMounted) fetchProperties();
    }).catch(() => {});

    // Subscription programs → màj compteur programmes actifs
    pb.collection('programs').subscribe('*', () => {
      if (isMounted) fetchPrograms();
    }).catch(() => {});

    return () => {
      isMounted = false;
      pb.collection('registrations').unsubscribe('*').catch(() => {});
      pb.collection('biens').unsubscribe('*').catch(() => {});
      pb.collection('programs').unsubscribe('*').catch(() => {});
    };
  }, []);

  // Total lots : valeur dynamique depuis programs (total_lots ou nb_lots), fallback 850
  const lotsObjectif = totalLots || 850;
  const progressPercent = inscrits !== null ? Math.min((inscrits / lotsObjectif) * 100, 100) : 0;
  const inscritsCount = inscrits !== null ? inscrits : 0;
  const displayInscrits = inscrits !== null ? inscrits.toLocaleString('fr-FR') : '—';
  const displayLotsObjectif = lotsObjectif.toLocaleString('fr-FR');
  const inscritText = inscritsCount > 1 ? 'inscrits' : 'inscrit';

  return (
    <section className="bg-[#F4F6FB] py-24 px-4">
      <div className="max-w-7xl mx-auto">
        
        {/* Counters Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          
          {/* Card 1: Enseignants inscrits */}
          <motion.div 
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0 }}
            viewport={{ once: true }}
            className="bg-white border border-[#E2E6F0] p-8 rounded-2xl shadow-sm hover:shadow-md hover:-translate-y-1 transition-all duration-300 text-center flex flex-col items-center justify-center"
          >
            <div className="text-5xl font-bold text-[#1400FF] font-display leading-none tracking-tight mb-3">
              <AnimatedCounter value={inscrits} />
            </div>
            <div className="text-sm text-gray-600 font-medium uppercase tracking-wider">
              Enseignants inscrits
            </div>
          </motion.div>

          {/* Card 2: Lots disponibles */}
          <motion.div 
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.15 }}
            viewport={{ once: true }}
            className="bg-white border border-[#E2E6F0] p-8 rounded-2xl shadow-sm hover:shadow-md hover:-translate-y-1 transition-all duration-300 text-center flex flex-col items-center justify-center"
          >
            <div className="text-5xl font-bold text-[#1400FF] font-display leading-none tracking-tight mb-3">
              <AnimatedCounter value={lotsDispo} />
            </div>
            <div className="text-sm text-gray-600 font-medium uppercase tracking-wider">
              Lots disponibles
            </div>
          </motion.div>

          {/* Card 3: Programmes actifs */}
          <motion.div 
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.3 }}
            viewport={{ once: true }}
            className="bg-white border border-[#E2E6F0] p-8 rounded-2xl shadow-sm hover:shadow-md hover:-translate-y-1 transition-all duration-300 text-center flex flex-col items-center justify-center"
          >
            <div className="text-5xl font-bold text-[#1400FF] font-display leading-none tracking-tight mb-3">
              <AnimatedCounter value={programmesActifs} />
            </div>
            <div className="text-sm text-gray-600 font-medium uppercase tracking-wider">
              Programmes actifs
            </div>
          </motion.div>

        </div>

        {/* Progress Bar Section */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.5 }}
          viewport={{ once: true }}
          className="mt-16 max-w-3xl mx-auto"
        >
          <div className="h-2 bg-[#E2E6F0] rounded-full overflow-hidden relative">
            <div 
              className="absolute top-0 left-0 h-full bg-[#1400FF] transition-all duration-1000 ease-out rounded-full"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
          <p className="text-sm text-gray-600 text-center mt-4 font-medium">
            Programme Ngolfagnick — <span className="font-bold text-gray-900">{displayInscrits}</span> {inscritText} sur <span className="font-bold text-gray-900">{displayLotsObjectif}</span> lots disponibles
          </p>
        </motion.div>

      </div>
    </section>
  );
};

export default StatisticsSection;
