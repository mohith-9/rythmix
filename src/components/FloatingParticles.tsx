import { Music2, Radio, Disc3 } from "lucide-react";

export const FloatingParticles = () => {
  const particles = [
    { Icon: Music2, delay: "0s", duration: "25s", left: "10%" },
    { Icon: Radio, delay: "5s", duration: "30s", left: "30%" },
    { Icon: Disc3, delay: "3s", duration: "28s", left: "50%" },
    { Icon: Music2, delay: "7s", duration: "26s", left: "70%" },
    { Icon: Radio, delay: "2s", duration: "32s", left: "85%" },
  ];

  return (
    <div className="fixed inset-0 pointer-events-none overflow-hidden z-0">
      {particles.map((particle, i) => (
        <div
          key={i}
          className="absolute bottom-0 text-primary/20 animate-drift"
          style={{
            left: particle.left,
            animationDelay: particle.delay,
            animationDuration: particle.duration,
          }}
        >
          <particle.Icon className="w-8 h-8" />
        </div>
      ))}
    </div>
  );
};
