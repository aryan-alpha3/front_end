

import React from "react";
import { useNavigate } from "react-router-dom";
import { CustomButton } from "@/components/common/CustomButton";
import FuturisticShield from "@/components/common/FuturisticShield";
import Triage from "@/assets/images/Triage.jpg"
import GNN from "@/assets/images/GNN.jpg"
import Supervisor from "@/assets/images/Supervisor.jpg"

export const LandingPage: React.FC = () => {
  const navigate = useNavigate();

  const layers = [
    {
      id: "triage",
      kicker: "Layer 01",
      title: "Triage Layer",
      description:
        "Filters noise. Flags real threats. Instantly prioritizes alerts so only the critical ones reach your team.",
      mediaAlt: "Triage Layer graphic",
      mediaSrc: Triage, // replace with your svg/png
    },
    {
      id: "supervisor",
      kicker: "Layer 02",
      title: "Supervisor Layer",
      description:
        "Specialized AI for every alert source. Uses tailored models to validate and escalate threats with precision.",
      mediaAlt: "Supervisor Layer graphic",
      mediaSrc: Supervisor,
    },
    {
      id: "investigation",
      kicker: "Layer 03",
      title: "Investigation Layer",
      description:
        "Understands attacks through AI reasoning. Maps connections using GNNs to auto‑investigate and explain threats.",
      mediaAlt: "Investigation Layer graphic",
      mediaSrc: GNN,
    },
  ];

  return (
    <div className="min-h-screen text-white ">

      {/* ===== FLOW 1: HERO ===== */}
      <section className="relative bg-[radial-gradient(circle_at_center,#032e30_0%,#0a0a0a_100%)]">
        <div className="mx-auto max-w-7xl grid grid-cols-1 lg:grid-cols-2 items-center gap-[clamp(1rem,3vw,2rem)] px-[clamp(1rem,3vw,2rem)] py-[clamp(2rem,6vw,5rem)] min-h-[calc(100vh-72px)]">
          {/* Left: Title & Subtitle */}
          <div className="order-2 lg:order-1">
            <h1 className="font-bold leading-tight mb-[clamp(0.5rem,2vw,1rem)] text-[clamp(2rem,4.5vw,3.75rem)]">
              <span className="bg-clip-text text-transparent bg-gradient-to-r from-white to-gray-300">
                The Autonomous SOC Platform for Real-Time Threat Response
              </span>
            </h1>
            <p className="text-gray-200/90 leading-relaxed mb-[clamp(1rem,3vw,1.5rem)] text-[clamp(1rem,2vw,1.25rem)] max-w-[60ch]">
              Triage. Supervise. Investigate. Alpha’s AI Layers Work Like a Cyber Brain to Outpace Every Threat.
            </p>

            <CustomButton
              title="Access the Dashboard"
              onClick={() => navigate("/app/dashboard")}
              className="px-[clamp(0.9rem,2.4vw,1.25rem)] py-[clamp(0.6rem,1.8vw,0.9rem)] text-[clamp(0.95rem,1.8vw,1rem)] rounded-lg border border-teal-700/50 bg-teal-800/10 hover:bg-teal-700/20"
            />
          </div>

          {/* Right: FuturisticShield visual */}
          <div className="order-1 lg:order-2 flex items-center justify-center">
            <div className="w-[clamp(260px,38vw,560px)] h-[clamp(220px,32vw,520px)] flex items-center justify-center rounded-2xl border border-white/10 bg-white/5">
              <FuturisticShield />
            </div>
          </div>
        </div>
      </section>

      {/* Dashboard Glimpse */}
{/* <section className="mb-[clamp(2rem,5vw,3rem)] text-center">
  <h3 className="text-[clamp(1.5rem,3vw,2rem)] font-semibold leading-tight mb-[clamp(0.5rem,1.5vw,1rem)]">
    Your Security Operations at a Glance
  </h3>
  <p className="text-[clamp(0.95rem,1.6vw,1.05rem)] text-gray-200/85 mb-[clamp(1.25rem,2vw,1.75rem)] max-w-[70ch] mx-auto">
    A unified dashboard that brings together real-time alerts, triage scoring, and AI-driven insights—all in one place.
  </p>

  <div className="mx-auto max-w-4xl flex items-center justify-center">
    <div className="w-[clamp(260px,60vw,960px)]   bg-white/5 overflow-hidden shadow-lg">
      <img
        src={DashboardGlmipse}
        alt="Dashboard Preview"
        className="w-full h-auto object-cover"
      />
    </div>
  </div>
</section> */}


      {/* ===== FLOW 2: PRODUCT LAYERS (long scroll) ===== */}
      <section id="layers" className="relative border-t border-white/10 bg-[linear-gradient(to_bottom,#0a0a0a_0%,#0a0a0a_80%,#032e30_100%)]">
        <div className="mx-auto max-w-7xl px-[clamp(1rem,3vw,2rem)] py-[clamp(2.5rem,6vw,5rem)]">
          <header className="mb-[clamp(1.5rem,4vw,2.5rem)]">
            <h2 className="text-[clamp(1.75rem,3.6vw,2.5rem)] font-semibold tracking-tight">What Alpha Offers</h2>
            <p className="text-[clamp(0.95rem,1.8vw,1.05rem)] text-gray-200/85 mt-[clamp(0.5rem,1.6vw,0.75rem)] max-w-[70ch]">
              Three synergistic AI layers deliver end‑to‑end security operations—reducing noise, elevating precision, and explaining root cause.
            </p>
          </header>

          <div className="flex flex-col gap-[clamp(2rem,6vw,4rem)]">
            {layers.map((item, idx) => (
              <section
                key={item.id}
                className={`grid grid-cols-1 lg:grid-cols-2 items-center gap-[clamp(1rem,3vw,2rem)] ${
                  idx % 2 === 0 ? "" : "lg:[&>div:first-child]:order-2 lg:[&>div:last-child]:order-1"
                }`}
              >
                {/* Left: Text */}
                <div>
                  <div className="text-teal-200/90 font-mono text-[clamp(0.75rem,1.4vw,0.9rem)] tracking-wide mb-[clamp(0.4rem,1.2vw,0.6rem)]">
                    {item.kicker}
                  </div>
                  <h3 className="text-[clamp(1.75rem,3.2vw,2.25rem)] font-bold leading-tight mb-[clamp(0.5rem,2vw,1rem)]">
                    {item.title}
                  </h3>
                  <p className="text-[clamp(0.98rem,1.8vw,1.08rem)] text-gray-200/90 leading-relaxed max-w-[70ch]">
                    {item.description}
                  </p>
                </div>

                {/* Right: Media placeholder (replace src) */}
                <div className="w-full  rounded-2xl border border-white/10 bg-white/5 flex items-center justify-center overflow-hidden">
                  {/* If you prefer inline SVG or a component, replace the <img /> */}
                  <img
                    src={item.mediaSrc}
                    alt={item.mediaAlt}
                    className="w-full h-full object-contain "
                  />
                </div>
              </section>
            ))}
          </div>
        </div>
      </section>

      {/* ===== FOOTER ===== */}
      
    </div>
  );
};

export default LandingPage;
