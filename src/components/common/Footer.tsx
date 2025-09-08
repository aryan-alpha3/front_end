import { Mail, MapPin, Phone } from "lucide-react";
import { Link } from "react-router-dom";

export default function Footer() {
  return (
    <footer id="contact" className="mt-auto border-t border-white/10 bg-[radial-gradient(circle_at_center,#032e30_0%,#0a0a0a_100%)]">
        <div className="mx-auto max-w-7xl px-[clamp(1rem,3vw,2rem)] py-[clamp(1.25rem,3.5vw,2rem)] grid gap-[clamp(1rem,3vw,2rem)] md:grid-cols-3">
          <div>
            <div className="font-semibold text-[clamp(1rem,2vw,1.15rem)] mb-[clamp(0.5rem,1.4vw,0.75rem)] text-white">Alpha SOC</div>
            <p className="text-gray-300/85 text-[clamp(0.9rem,1.6vw,0.98rem)] max-w-[45ch]">
              The Autonomous SOC Platform built to triage, supervise, and investigate at machine speed.
            </p>
          </div>

          <div>
            <div className="font-semibold text-[clamp(1rem,2vw,1.15rem)] mb-[clamp(0.5rem,1.4vw,0.75rem)] text-white">Contact</div>
            <ul className="space-y-[clamp(0.4rem,1.2vw,0.6rem)] text-[clamp(0.9rem,1.6vw,0.98rem)]">
              <li className="flex items-center gap-2 text-gray-300/85"><Mail className="w-4 h-4" /><a className="hover:underline" href="mailto:support@alpha.soc">support@alpha.soc</a></li>
              <li className="flex items-center gap-2 text-gray-300/85"><Phone className="w-4 h-4" /><a className="hover:underline" href="tel:+10000000000">+1 (000) 000‑0000</a></li>
              <li className="flex items-center gap-2 text-gray-300/85"><MapPin className="w-4 h-4" /><span>Global • Remote‑first</span></li>
            </ul>
          </div>

          <div>
            <div className="font-semibold text-[clamp(1rem,2vw,1.15rem)] mb-[clamp(0.5rem,1.4vw,0.75rem)] text-white">Links</div>
            <ul className="space-y-[clamp(0.4rem,1.2vw,0.6rem)] text-[clamp(0.9rem,1.6vw,0.98rem)]">
              <li><a className="hover:underline text-gray-300/85" href="#layers">Product Layers</a></li>
              <li><Link className="hover:underline text-gray-300/85" to="/app/dashboard">Dashboard</Link></li>
              <li><a className="hover:underline text-gray-300/85" href="#">Privacy & Terms</a></li>
            </ul>
          </div>
        </div>
        <div className="text-center text-gray-400 text-[clamp(0.8rem,1.4vw,0.9rem)] pb-[clamp(1rem,2.5vw,1.5rem)]">
          © {new Date().getFullYear()} Alpha SOC. All rights reserved.
        </div>
      </footer>
  )
}
