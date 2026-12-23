import { Truck, ShieldCheck, RotateCcw } from "lucide-react";
import { FREE_SHIPPING_THRESHOLD, money } from "../data/products.js";

const items = [
  { icon: Truck, title: "Free shipping", text: `On orders ${money(FREE_SHIPPING_THRESHOLD)}+` },
  { icon: ShieldCheck, title: "Secure checkout", text: "Payments by Razorpay" },
  { icon: RotateCcw, title: "Order support", text: "Track and return from your account" },
];

export default function ServiceStrip() {
  return (
    <div className="border-b border-line bg-white">
      <ul className="page-shell grid grid-cols-3 gap-4 py-5 max-md:grid-cols-1 max-md:gap-3">
        {items.map(({ icon: Icon, title, text }) => (
          <li key={title} className="flex items-center gap-3 md:justify-center">
            <Icon size={22} strokeWidth={1.5} className="shrink-0 text-mocha" />
            <span className="text-[14px] leading-snug"><b className="block font-semibold text-ink">{title}</b><span className="text-muted">{text}</span></span>
          </li>
        ))}
      </ul>
    </div>
  );
}
