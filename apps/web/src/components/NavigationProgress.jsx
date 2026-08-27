import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';

const NavigationProgress = () => {
  const location = useLocation();
  const [width, setWidth]     = useState(0);
  const [visible, setVisible] = useState(false);
  const timers = useRef([]);

  const clear = () => { timers.current.forEach(clearTimeout); timers.current = []; };

  useEffect(() => {
    clear();
    setWidth(0);
    setVisible(true);

    timers.current = [
      setTimeout(() => setWidth(30),  30),
      setTimeout(() => setWidth(65), 150),
      setTimeout(() => setWidth(85), 400),
      setTimeout(() => setWidth(100), 700),
      setTimeout(() => setVisible(false), 1000),
    ];

    return clear;
  }, [location.key]);

  if (!visible) return null;

  return (
    <div
      className="fixed top-0 left-0 z-[9999] h-[3px] bg-[#1400FF]"
      style={{ width: `${width}%`, transition: 'width 0.3s ease-out' }}
    />
  );
};

export default NavigationProgress;
