import { Link } from 'react-router-dom';
import { Leaf, Mail, MapPin, Phone } from 'lucide-react';

export function Footer() {
  return (
    <footer className="mt-20 border-t border-cream-300 bg-forest-900 text-cream-100">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:grid-cols-2 sm:px-6 lg:grid-cols-4 lg:px-8">
        <div>
          <Link to="/" className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-sage-400 text-forest-900">
              <Leaf className="h-5 w-5" />
            </span>
            <span className="font-display text-xl font-bold text-white">EcoStyle AI</span>
          </Link>
          <p className="mt-4 text-sm leading-relaxed text-cream-200/75">
            Thoughtful, AI-assisted sustainable fashion. Discover garments that fit your style and
            explore transparent, lower-impact alternatives before you buy.
          </p>
        </div>

        <div>
          <h4 className="text-sm font-semibold uppercase tracking-wider text-sage-200">Shop</h4>
          <ul className="mt-4 space-y-2.5 text-sm text-cream-200/80">
            <li><Link to="/shop" className="hover:text-white">All Products</Link></li>
            <li><Link to="/shop?category=mens-clothing" className="hover:text-white">Men's Clothing</Link></li>
            <li><Link to="/shop?category=womens-clothing" className="hover:text-white">Women's Clothing</Link></li>
            <li><Link to="/shop?category=shoes" className="hover:text-white">Shoes</Link></li>
            <li><Link to="/shop?category=bags" className="hover:text-white">Bags &amp; Accessories</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="text-sm font-semibold uppercase tracking-wider text-sage-200">Features</h4>
          <ul className="mt-4 space-y-2.5 text-sm text-cream-200/80">
            <li><Link to="/try-on" className="hover:text-white">AI Virtual Try-On</Link></li>
            <li><Link to="/sustainable" className="hover:text-white">Sustainable Picks</Link></li>
            <li><Link to="/categories" className="hover:text-white">Browse Categories</Link></li>
            <li><Link to="/wishlist" className="hover:text-white">Wishlist</Link></li>
            <li><Link to="/profile" className="hover:text-white">Order Tracking</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="text-sm font-semibold uppercase tracking-wider text-sage-200">Contact (Demo)</h4>
          <ul className="mt-4 space-y-3 text-sm text-cream-200/80">
            <li className="flex items-start gap-2.5">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-sage-300" />
              <span>Indiranagar, Bengaluru, Karnataka, India</span>
            </li>
            <li className="flex items-center gap-2.5">
              <Mail className="h-4 w-4 shrink-0 text-sage-300" />
              <span>hello@ecostyle.demo</span>
            </li>
            <li className="flex items-center gap-2.5">
              <Phone className="h-4 w-4 shrink-0 text-sage-300" />
              <span>+91 80 0000 1234 (Demo Support)</span>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-white/10 px-4 py-5 text-center text-xs text-cream-200/60">
        © {new Date().getFullYear()} EcoStyle AI · College Buildathon Demonstration · Uses synthetic demo data and simulated sandbox payments only. Sustainability labels marked "Unverified" are illustrative.
      </div>
    </footer>
  );
}
